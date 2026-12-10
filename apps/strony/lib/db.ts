import { promises as fs } from "node:fs";
import path from "node:path";
import { Pool } from "pg";

/**
 * Trwały zapis danych serwisu. Dwa tryby, ta sama obsługa w reszcie kodu:
 * - baza Postgres na naszym serwerze, gdy jest STRONY_DATABASE_URL (schemat "strony", plik db/strony/0001_strony.sql),
 * - plik JSON w katalogu .data (lokalnie i jako zapas), gdy bazy nie ma. Na serwerze katalog musi leżeć na trwałym wolumenie.
 * Każdy rekord ma rodzaj (kind), identyfikator, opcjonalnie stronę (slug) i treść w JSON.
 */

export type Kind = "lead" | "order" | "file" | "chat" | "analysis" | "site" | "code" | "mail" | "payment" | "setting" | "inquiry" | "upload" | "prospect" | "listing" | "contact" | "suppression" | "inmail";

export type Row<T = unknown> = { kind: Kind; id: string; slug: string | null; data: T; createdAt: number };

type ListOpts = { slug?: string; limit?: number; since?: number };

interface Backend {
  readonly name: "postgres" | "plik";
  put(row: Row): Promise<void>;
  get(kind: Kind, id: string): Promise<Row | null>;
  list(kind: Kind, opts: ListOpts): Promise<Row[]>;
  count(kind: Kind, opts: ListOpts): Promise<number>;
  remove(kind: Kind, id: string): Promise<boolean>;
}

/** Ile rekordów danego rodzaju trzymamy w pliku (baza nie ma limitu). Najstarsze wypadają pierwsze. */
const FILE_CAP: Partial<Record<Kind, number>> = { chat: 3000, mail: 2000, code: 500, inmail: 3000 };
const DEFAULT_CAP = 5000;

// ---------- Postgres ----------

const DDL = `
create schema if not exists strony;
create table if not exists strony.records (
  kind text not null, id text not null, slug text, data jsonb not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (kind, id)
);
create index if not exists records_kind_slug_idx on strony.records (kind, slug, created_at desc);
create index if not exists records_kind_created_idx on strony.records (kind, created_at desc);`;

type PgRow = { kind: Kind; id: string; slug: string | null; data: unknown; created_ms: string };

class PgBackend implements Backend {
  readonly name = "postgres" as const;
  private ready: Promise<void> | null = null;
  constructor(private pool: Pool) {}

  private ensure(): Promise<void> {
    this.ready ??= (async () => {
      try {
        await this.pool.query(DDL);
      } catch (err) {
        // Rola bez prawa do zakładania schematu: wystarczy, że tabelę założył właściciel bazy.
        const r = await this.pool.query<{ t: string | null }>("select to_regclass('strony.records')::text as t");
        if (!r.rows[0]?.t) {
          this.ready = null;
          throw new Error(`Brak tabeli strony.records. Właściciel bazy musi uruchomić db/strony/0001_strony.sql (${(err as Error).message}).`);
        }
      }
    })();
    return this.ready;
  }

  private map(r: PgRow): Row {
    return { kind: r.kind, id: r.id, slug: r.slug, data: r.data, createdAt: Number(r.created_ms) };
  }

  async put(row: Row) {
    await this.ensure();
    await this.pool.query(
      `insert into strony.records (kind, id, slug, data, created_at)
       values ($1, $2, $3, $4::jsonb, to_timestamp($5 / 1000.0))
       on conflict (kind, id) do update set slug = excluded.slug, data = excluded.data, updated_at = now()`,
      [row.kind, row.id, row.slug, JSON.stringify(row.data), row.createdAt],
    );
  }

  async get(kind: Kind, id: string) {
    await this.ensure();
    const r = await this.pool.query<PgRow>(
      `select kind, id, slug, data, (extract(epoch from created_at) * 1000)::bigint as created_ms
       from strony.records where kind = $1 and id = $2`,
      [kind, id],
    );
    return r.rows[0] ? this.map(r.rows[0]) : null;
  }

  private where(kind: Kind, opts: ListOpts): { sql: string; params: unknown[] } {
    const params: unknown[] = [kind];
    let sql = "kind = $1";
    if (opts.slug !== undefined) {
      params.push(opts.slug);
      sql += ` and slug = $${params.length}`;
    }
    if (opts.since !== undefined) {
      params.push(opts.since);
      sql += ` and created_at >= to_timestamp($${params.length} / 1000.0)`;
    }
    return { sql, params };
  }

  async list(kind: Kind, opts: ListOpts) {
    await this.ensure();
    const { sql, params } = this.where(kind, opts);
    params.push(Math.min(opts.limit ?? 1000, 5000));
    const r = await this.pool.query<PgRow>(
      `select kind, id, slug, data, (extract(epoch from created_at) * 1000)::bigint as created_ms
       from strony.records where ${sql} order by created_at desc limit $${params.length}`,
      params,
    );
    return r.rows.map((x) => this.map(x));
  }

  async count(kind: Kind, opts: ListOpts) {
    await this.ensure();
    const { sql, params } = this.where(kind, opts);
    const r = await this.pool.query<{ n: string }>(`select count(*)::bigint as n from strony.records where ${sql}`, params);
    return Number(r.rows[0]?.n ?? 0);
  }

  async remove(kind: Kind, id: string) {
    await this.ensure();
    const r = await this.pool.query("delete from strony.records where kind = $1 and id = $2", [kind, id]);
    return (r.rowCount ?? 0) > 0;
  }
}

// ---------- Plik JSON ----------

type FileState = Record<string, Row[]>; // kind -> rekordy od najnowszego

class FileBackend implements Backend {
  readonly name = "plik" as const;
  private state: FileState | null = null;
  private loading: Promise<FileState> | null = null;
  private writing: Promise<void> = Promise.resolve();
  private dirty = false;
  constructor(private file: string) {}

  private async load(): Promise<FileState> {
    if (this.state) return this.state;
    this.loading ??= (async () => {
      try {
        const parsed = JSON.parse(await fs.readFile(this.file, "utf8")) as FileState;
        this.state = parsed && typeof parsed === "object" ? parsed : {};
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
          // Uszkodzony plik: odkładamy kopię i zaczynamy od pustego, zamiast tracić ją przy pierwszym zapisie.
          await fs.copyFile(this.file, `${this.file}.uszkodzony-${Date.now()}`).catch(() => {});
          console.error(`[dane] nie da się odczytać ${this.file}: ${(err as Error).message}`);
        }
        this.state = {};
      }
      return this.state;
    })();
    return this.loading;
  }

  /** Zapis całego pliku po kolei (bez wyścigów): najpierw plik tymczasowy, potem zamiana nazwy. */
  private persist(): Promise<void> {
    this.dirty = true;
    this.writing = this.writing.then(async () => {
      if (!this.dirty || !this.state) return;
      this.dirty = false;
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(this.state), { mode: 0o600 });
      await fs.rename(tmp, this.file);
    });
    return this.writing.catch((err) => console.error(`[dane] zapis ${this.file}: ${(err as Error).message}`));
  }

  private bucket(s: FileState, kind: Kind): Row[] {
    return (s[kind] ??= []);
  }

  async put(row: Row) {
    const s = await this.load();
    const list = this.bucket(s, row.kind);
    const i = list.findIndex((r) => r.id === row.id);
    if (i >= 0) list[i] = { ...row, createdAt: list[i].createdAt };
    else {
      list.unshift(row);
      list.sort((a, b) => b.createdAt - a.createdAt);
      const cap = FILE_CAP[row.kind] ?? DEFAULT_CAP;
      if (list.length > cap) list.length = cap;
    }
    await this.persist();
  }

  async get(kind: Kind, id: string) {
    const s = await this.load();
    return this.bucket(s, kind).find((r) => r.id === id) ?? null;
  }

  private filter(rows: Row[], opts: ListOpts): Row[] {
    return rows.filter((r) => (opts.slug === undefined || r.slug === opts.slug) && (opts.since === undefined || r.createdAt >= opts.since));
  }

  async list(kind: Kind, opts: ListOpts) {
    const s = await this.load();
    return this.filter(this.bucket(s, kind), opts).slice(0, opts.limit ?? 1000);
  }

  async count(kind: Kind, opts: ListOpts) {
    const s = await this.load();
    return this.filter(this.bucket(s, kind), opts).length;
  }

  async remove(kind: Kind, id: string) {
    const s = await this.load();
    const list = this.bucket(s, kind);
    const i = list.findIndex((r) => r.id === id);
    if (i < 0) return false;
    list.splice(i, 1);
    await this.persist();
    return true;
  }
}

// ---------- Wybór trybu ----------

const g = globalThis as unknown as { __stronyDb?: Backend };

export function dataDir(): string {
  return process.env.STRONY_DATA_DIR || path.join(process.cwd(), ".data");
}

function backend(): Backend {
  if (!g.__stronyDb) {
    const url = process.env.STRONY_DATABASE_URL;
    g.__stronyDb = url ? new PgBackend(new Pool({ connectionString: url, max: 5 })) : new FileBackend(path.join(dataDir(), "strony.json"));
  }
  return g.__stronyDb;
}

export function storageName(): "postgres" | "plik" {
  return process.env.STRONY_DATABASE_URL ? "postgres" : "plik";
}

export const db = {
  put: <T>(kind: Kind, id: string, slug: string | null, data: T, createdAt = Date.now()) =>
    backend().put({ kind, id, slug, data, createdAt }),
  get: async <T>(kind: Kind, id: string): Promise<Row<T> | null> => (await backend().get(kind, id)) as Row<T> | null,
  list: async <T>(kind: Kind, opts: ListOpts = {}): Promise<Row<T>[]> => (await backend().list(kind, opts)) as Row<T>[],
  count: (kind: Kind, opts: ListOpts = {}) => backend().count(kind, opts),
  remove: (kind: Kind, id: string) => backend().remove(kind, id),
};

/** Sprawdzenie dla panelu operatora: czy zapis działa (bez rzucania wyjątku). */
export async function storageHealth(): Promise<{ ok: boolean; name: "postgres" | "plik"; error?: string }> {
  try {
    await backend().count("site", {});
    return { ok: true, name: backend().name };
  } catch (err) {
    return { ok: false, name: backend().name, error: (err as Error).message };
  }
}
