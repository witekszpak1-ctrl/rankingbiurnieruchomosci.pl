import { createHash, createHmac } from "node:crypto";

import type { AuditResult } from "../audit";
import { query, withTransaction } from "../db";
import { normalizePromptText, promptHash } from "../measure";
import { getSecret } from "../secrets-repo";
import { LANGUAGE, LOCATION, type LibraryPrompt, type LivePlatform } from "./prompts";
import type { Keys } from "./providers";
import { COMMON_SEED, lowercaseWords, placeWords, type KnownBrand, type Mention, type Parsed } from "./text";

/** Zapis i odczyt analiz na żywo (db/geo/0019_analiza_na_zywo.sql) oraz odpowiedzi do wspólnej biblioteki pomiarów. */

export const PER_VISITOR_PER_DAY = 3;
export const PER_SITE_PER_DAY = 100;
export const RESULT_DAYS = 7;
/** Przebieg bez zmian dłużej niż tyle minut uznajemy za przerwany (funkcja serwera skończyła się w trakcie). */
export const STALE_MINUTES = 6;
const EXCERPT_CHARS = 2000;
const OWN_PORTAL_DOMAIN = "rankingbiurnieruchomosci.pl";

export type LiveStatus = "running" | "needs_input" | "done" | "failed";

export type Detected = {
  name?: string;
  nameSource?: string;
  city?: string | null;
  citySource?: string | null;
  industry?: string | null;
  industryScore?: number | null;
  finalUrl?: string;
  /** Szczegół błędu dla admina (kod dostawcy itp.), nie pokazujemy go odwiedzającemu. */
  problem?: string;
};

export type LiveRow = {
  id: string;
  domain: string;
  status: LiveStatus;
  stage: string | null;
  firmName: string | null;
  brandId: string | null;
  city: string | null;
  industry: string | null;
  detected: Detected;
  callsTotal: number;
  callsDone: number;
  callsFailed: number;
  costUsd: number | null;
  result: AuditResult | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
  finishedAt: string | null;
};

type Raw = {
  id: string;
  domain: string;
  status: LiveStatus;
  stage: string | null;
  firm_name: string | null;
  brand_id: string | null;
  city: string | null;
  industry: string | null;
  detected: Detected | null;
  calls_total: number;
  calls_done: number;
  calls_failed: number;
  cost_usd: string | null;
  result: AuditResult | null;
  error: string | null;
  created_at: Date;
  updated_at: Date;
  finished_at: Date | null;
  stale: boolean;
};

const COLS = `id, domain, status, stage, firm_name, brand_id, city, industry, detected, calls_total, calls_done, calls_failed,
  cost_usd, result, error, created_at, updated_at, finished_at,
  (status = 'running' and updated_at < now() - make_interval(mins => ${STALE_MINUTES})) as stale`;

function toRow(r: Raw): LiveRow {
  return {
    id: r.id,
    domain: r.domain,
    // Przerwany przebieg pokazujemy jako nieudany (można go powtórzyć).
    status: r.stale ? "failed" : r.status,
    stage: r.stage,
    firmName: r.firm_name,
    brandId: r.brand_id,
    city: r.city,
    industry: r.industry,
    detected: r.detected ?? {},
    callsTotal: r.calls_total,
    callsDone: r.calls_done,
    callsFailed: r.calls_failed,
    costUsd: r.cost_usd === null ? null : Number(r.cost_usd),
    result: r.result,
    error: r.stale ? "Analiza została przerwana. Spróbuj ponownie." : r.error,
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
    finishedAt: r.finished_at ? r.finished_at.toISOString() : null,
  };
}

/** Skrót odwiedzającego: HMAC z adresu IP (samego IP nie zapisujemy). */
export function visitorHash(ip: string | null): string {
  const secret = process.env.GEO_SESSION_SECRET || process.env.GEO_SECRETS_KEY || "aistats-analiza";
  return createHmac("sha256", secret).update(ip || "brak-ip").digest("hex").slice(0, 32);
}

/** Klucze dostawców z panelu. Brak GEO_SECRETS_KEY albo tabeli = brak kluczy (analiza niedostępna), bez wyjątku. */
export async function loadKeys(): Promise<Keys> {
  const one = async (name: string) => {
    try {
      return await getSecret(name);
    } catch {
      return null;
    }
  };
  const [litescrape, dataforseo, anthropic] = await Promise.all([one("litescrape"), one("dataforseo"), one("anthropic")]);
  return { litescrape, dataforseo, anthropic };
}

/** Najnowszy przebieg dla domeny z ostatnich 7 dni (dowolny stan). */
export async function latestLive(domain: string): Promise<LiveRow | null> {
  const rows = await query<Raw>(
    `select ${COLS} from geo.live_audits where domain = $1 and created_at > now() - make_interval(days => $2) order by created_at desc limit 1`,
    [domain, RESULT_DAYS],
  );
  return rows[0] ? toRow(rows[0]) : null;
}

export async function liveById(id: string): Promise<LiveRow | null> {
  const rows = await query<Raw>(`select ${COLS} from geo.live_audits where id = $1`, [id]);
  return rows[0] ? toRow(rows[0]) : null;
}

/** Najnowszy gotowy wynik dla domeny z ostatnich 7 dni. */
export async function latestDoneLive(domain: string): Promise<LiveRow | null> {
  const rows = await query<Raw>(
    `select ${COLS} from geo.live_audits
      where domain = $1 and status = 'done' and result is not null and finished_at > now() - make_interval(days => $2)
      order by finished_at desc limit 1`,
    [domain, RESULT_DAYS],
  );
  return rows[0] ? toRow(rows[0]) : null;
}

export type StartOutcome =
  | { kind: "existing"; row: LiveRow }
  | { kind: "started"; row: LiveRow }
  | { kind: "limit_visitor" }
  | { kind: "limit_site" };

/**
 * Nowy przebieg z limitami, pod blokadą (dwie karty z tym samym adresem nie uruchomią dwóch analiz):
 * istniejący wynik z 7 dni, trwający przebieg albo czekający na miasto i branżę wracają bez nowych kosztów.
 */
export async function startLive(domain: string, visitor: string, seed: { firmName?: string | null; brandId?: string | null; city?: string | null; industry?: string | null }): Promise<StartOutcome> {
  return withTransaction(async (c) => {
    await c.query("select pg_advisory_xact_lock(hashtext('geo.live_audits'))");
    const existing = await c.query<Raw>(
      `select ${COLS} from geo.live_audits
        where domain = $1 and created_at > now() - make_interval(days => $2)
          and (status = 'needs_input' or (status = 'done' and result is not null)
               or (status = 'running' and updated_at >= now() - make_interval(mins => ${STALE_MINUTES})))
        order by created_at desc limit 1`,
      [domain, RESULT_DAYS],
    );
    if (existing.rows[0]) return { kind: "existing", row: toRow(existing.rows[0]) };
    const counts = await c.query<{ mine: number; all: number }>(
      `select count(*) filter (where visitor = $1)::int as mine, count(*)::int as all
         from geo.live_audits where created_at > now() - interval '24 hours'`,
      [visitor],
    );
    const { mine, all } = counts.rows[0] ?? { mine: 0, all: 0 };
    if (mine >= PER_VISITOR_PER_DAY) return { kind: "limit_visitor" };
    if (all >= PER_SITE_PER_DAY) return { kind: "limit_site" };
    const ins = await c.query<Raw>(
      `insert into geo.live_audits (domain, visitor, status, stage, firm_name, brand_id, city, industry)
       values ($1, $2, 'running', 'strona', $3, $4, $5, $6) returning ${COLS}`,
      [domain, visitor, seed.firmName ?? null, seed.brandId ?? null, seed.city ?? null, seed.industry ?? null],
    );
    return { kind: "started", row: toRow(ins.rows[0]) };
  });
}

export type LivePatch = Partial<{
  status: LiveStatus;
  stage: string | null;
  firmName: string | null;
  city: string | null;
  industry: string | null;
  detected: Detected;
  callsTotal: number;
  callsDone: number;
  callsFailed: number;
  costUsd: number | null;
  result: AuditResult | null;
  error: string | null;
  finished: boolean;
}>;

const PATCH_COLUMNS: Record<string, string> = {
  status: "status",
  stage: "stage",
  firmName: "firm_name",
  city: "city",
  industry: "industry",
  detected: "detected",
  callsTotal: "calls_total",
  callsDone: "calls_done",
  callsFailed: "calls_failed",
  costUsd: "cost_usd",
  result: "result",
  error: "error",
};

export async function updateLive(id: string, patch: LivePatch): Promise<void> {
  const sets: string[] = ["updated_at = now()"];
  const params: unknown[] = [id];
  for (const [k, col] of Object.entries(PATCH_COLUMNS)) {
    const v = (patch as Record<string, unknown>)[k];
    if (v === undefined) continue;
    params.push(col === "detected" || col === "result" ? (v === null ? null : JSON.stringify(v)) : col === "error" && typeof v === "string" ? v.slice(0, 500) : v);
    sets.push(`${col} = $${params.length}`);
  }
  if (patch.finished) sets.push("finished_at = now()");
  await query(`update geo.live_audits set ${sets.join(", ")} where id = $1`, params);
}

/** Przebieg czekający na miasto i branżę: dokładamy wybór odwiedzającego i ruszamy dalej (bez nowego limitu). */
export async function resumeLive(id: string, city: string, industry: string): Promise<boolean> {
  const rows = await query<{ id: string }>(
    `update geo.live_audits set status = 'running', stage = 'pytania', city = $2, industry = $3, error = null, updated_at = now()
      where id = $1 and status = 'needs_input' returning id`,
    [id, city, industry],
  );
  return rows.length > 0;
}

// ----------------------------------------------------------------------------- katalog i biblioteka

export async function catalogCities(): Promise<string[]> {
  const rows = await query<{ name: string }>(`select distinct name from public.cities where name is not null order by name`);
  return rows.map((r) => r.name);
}

/** Opublikowane firmy branży w mieście (nazwa i domeny), do rozpoznawania wzmianek, jak known_brands w robocie. */
export async function knownBrandsForCity(city: string, industry: string): Promise<KnownBrand[]> {
  const rows = await query<{ id: string; name: string; hosts: string[] }>(
    `select b.id, b.name, coalesce(array_agg(distinct d.host) filter (where d.host is not null), '{}') as hosts
       from public.listings l
       join public.brands b on b.id = l.brand_id
       join public.verticals v on v.id = l.vertical_id
       join public.cities c on c.id = l.city_id
       left join public.domains d on d.brand_id = b.id
      where l.status = 'published' and lower(c.name) = lower($1) and v.slug = $2
      group by b.id, b.name`,
    [city, industry],
  );
  return rows.map((r) => [String(r.id), r.name, r.hosts ?? []]);
}

/** Zwykłe słowa i słowa z nazw miejscowości (jak common_words w robocie, na mniejszej próbie odpowiedzi). */
export async function commonWords(): Promise<Set<string>> {
  const [texts, cities] = await Promise.all([
    query<{ answer_excerpt: string }>(`select answer_excerpt from geo.measurements where status = 'done' and answer_excerpt is not null order by measured_at desc limit 2000`),
    catalogCities(),
  ]);
  return new Set([...COMMON_SEED, ...lowercaseWords(texts.map((t) => t.answer_excerpt)), ...placeWords(cities)]);
}

/** Pytanie, pomiar, wzmianki i cytowania w jednej transakcji (jak save_measurement w robocie). */
export async function saveMeasurement(
  prompt: LibraryPrompt,
  platform: LivePlatform,
  key: string,
  parsed: Parsed | null,
  mentions: Mention[],
  status: "done" | "failed",
  error: string | null,
): Promise<{ id: string; measuredAt: Date }> {
  const norm = normalizePromptText(prompt.text);
  return withTransaction(async (c) => {
    const p = await c.query<{ id: string }>(
      `insert into geo.prompts (text, text_hash, language, industry, city, intent, source)
       values ($1, $2, $3, $4, $5, $6, 'template')
       on conflict (text_hash, language) do update set industry = coalesce(geo.prompts.industry, excluded.industry),
         city = coalesce(geo.prompts.city, excluded.city), intent = coalesce(geo.prompts.intent, excluded.intent)
       returning id`,
      [norm, promptHash(norm), LANGUAGE, prompt.industry, prompt.city, prompt.intent],
    );
    const answer = parsed?.answerText ?? "";
    const m = await c.query<{ id: string; measured_at: Date | null }>(
      `insert into geo.measurements (prompt_id, platform, model, mode, web_search, location, language, provider, provider_task_id,
              cache_key, status, error, answer_excerpt, answer_hash, measured_at, cost_usd)
       values ($1, $2, $3, $4, true, $5, $6, $7, $8, $9, $10, $11, $12, $13, case when $10 = 'done' then now() end, $14)
       returning id, measured_at`,
      [
        p.rows[0].id,
        platform.name,
        parsed?.model ? parsed.model.slice(0, 80) : platform.model,
        platform.mode,
        LOCATION,
        LANGUAGE,
        platform.provider,
        parsed?.taskId ? parsed.taskId.slice(0, 120) : null,
        key,
        status,
        error ? error.slice(0, 500) : null,
        parsed ? answer.slice(0, EXCERPT_CHARS) : null,
        parsed ? createHash("sha256").update(answer).digest("hex") : null,
        parsed?.costUsd ?? null,
      ],
    );
    const mid = m.rows[0].id;
    for (const x of mentions) {
      await c.query(
        `insert into geo.mentions (measurement_id, position, name, domain, brand_id, match_method, recommended, snippet, card_position)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [mid, x.position, x.name, x.domain, x.brandId, x.matchMethod, x.recommended, x.snippet, x.cardPosition],
      );
    }
    let pos = 0;
    for (const cit of parsed?.citations ?? []) {
      pos++;
      await c.query(
        `insert into geo.citations (measurement_id, position, url, domain, title, is_own_portal) values ($1, $2, $3, $4, $5, $6)`,
        [mid, pos, cit.url.slice(0, 2000), cit.domain.slice(0, 253), cit.title, cit.domain === OWN_PORTAL_DOMAIN || cit.domain.endsWith(`.${OWN_PORTAL_DOMAIN}`)],
      );
    }
    return { id: mid, measuredAt: m.rows[0].measured_at ?? new Date() };
  });
}

/** Ostatnie analizy do panelu admina. */
export async function recentLive(limit = 100): Promise<LiveRow[]> {
  const rows = await query<Raw>(`select ${COLS} from geo.live_audits order by created_at desc limit $1`, [limit]);
  return rows.map(toRow);
}

export async function liveTotals(): Promise<{ day: number; week: number; costWeek: number }> {
  const rows = await query<{ day: number; week: number; cost_week: string | null }>(
    `select count(*) filter (where created_at > now() - interval '24 hours')::int as day,
            count(*)::int as week, sum(cost_usd) as cost_week
       from geo.live_audits where created_at > now() - interval '7 days'`,
  );
  const r = rows[0];
  return { day: r?.day ?? 0, week: r?.week ?? 0, costWeek: r?.cost_week ? Number(r.cost_week) : 0 };
}
