import { cache } from "react";

import { query } from "./db";
import { portalLabelSql } from "./portal-label";
import { type Filter, type MailItem, type Source, UNKNOWN_PORTAL } from "./zgloszenia";

/** Zgłoszenia ze wszystkich portali: widok geo.v_zgloszenia i funkcja geo.set_zgloszenie_status (db/geo/0020_zgloszenia.sql). */

export const MIGRATION_0020_HINT = "Skrzynka zgłoszeń czeka na migrację bazy db/geo/0020_zgloszenia.sql.";

export type Zgloszenie = {
  source: Source; id: string; portal: string | null; portalName: string | null; portalUrl: string | null; kind: string; status: string;
  name: string | null; role: string | null; email: string; phone: string | null; nip: string | null; message: string | null;
  createdAt: Date; handledAt: Date | null; firmName: string | null; listingId: string | null; cityName: string | null; firmPath: string | null; registryNip: string | null;
};

/** Czekające = wszystko, czego nikt nie zamknął (nowe i w toku). */
const OPEN = "z.status in ('new', 'in_progress')";

const SELECT = `select z.source, z.id, z.portal, ${portalLabelSql()} as "portalName", p.url as "portalUrl", z.kind, z.status, z.name, z.role, z.email,
            z.phone, z.nip, z.message, z.created_at as "createdAt", z.handled_at as "handledAt", z.firm_name as "firmName",
            z.listing_id as "listingId", z.city_name as "cityName", z.firm_path as "firmPath", z.registry_nip as "registryNip"
       from geo.v_zgloszenia z left join geo.portals p on p.slug = z.portal`;

export const LIST_LIMIT = 300;

export async function listZgloszenia(f: Filter, limit = LIST_LIMIT): Promise<Zgloszenie[]> {
  const params: unknown[] = [];
  const where = [f.open ? OPEN : `not (${OPEN})`];
  if (f.source) { params.push(f.source); where.push(`z.source = $${params.length}`); }
  if (f.portal === UNKNOWN_PORTAL) where.push("z.portal is null");
  else if (f.portal) { params.push(f.portal); where.push(`z.portal = $${params.length}`); }
  if (f.q) { params.push(f.q); where.push(`strpos(lower(concat_ws(' ', z.firm_name, z.city_name, z.name, z.email, z.phone, z.nip, z.message)), lower($${params.length})) > 0`); }
  params.push(limit);
  return query<Zgloszenie>(`${SELECT} where ${where.join(" and ")} order by z.created_at desc limit $${params.length}`, params);
}

export async function getZgloszenie(source: Source, id: string): Promise<Zgloszenie | null> {
  return (await query<Zgloszenie>(`${SELECT} where z.source = $1 and z.id = $2`, [source, id]))[0] ?? null;
}

/**
 * Kontakt od właściciela firmy (Witek 31.12.2026: zgłoszenie właściciela od razu uzupełnia naszą bazę, ale niejawnie).
 * Bierzemy go wprost ze zgłoszeń, a nie z tabeli contacts, bo z niej telefon trafia na publiczny profil, a robot ją nadpisuje.
 * Dzięki temu kontakt jest od chwili wysłania formularza i znika razem ze zgłoszeniem po 24 miesiącach, jak w polityce prywatności.
 * Firma w kilku miastach ma kilka wpisów: łączy je wspólna domena. Zgłoszeń odrzuconych i próśb o usunięcie firmy nie pokazujemy.
 */
export type OwnerContact = { id: string; name: string | null; role: string | null; email: string; phone: string | null; status: string; createdAt: Date };

const OWNER_OF = (listing: string) => `z.source = 'claims' and z.kind <> 'remove' and z.status <> 'rejected' and (z.listing_id = ${listing} or z.listing_id in (
  select o.listing_id from geo.v_portal_firm_domains m join geo.v_portal_firm_domains o on o.host = m.host where m.listing_id = ${listing}))`;

export async function loadOwnerContacts(listingId: string): Promise<OwnerContact[]> {
  return query<OwnerContact>(
    `select z.id, z.name, z.role, z.email, z.phone, z.status, z.created_at as "createdAt" from geo.v_zgloszenia z
      where ${OWNER_OF("$1::uuid")} order by z.created_at desc`,
    [listingId],
  );
}

/** Które z podanych wpisów mają kontakt od właściciela (oznaczenie na liście firm). */
export async function listingsWithOwner(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const rows = await query<{ id: string }>(
    `select x.id from unnest($1::uuid[]) as x(id) where exists (select 1 from geo.v_zgloszenia z where ${OWNER_OF("x.id")})`,
    [ids],
  );
  return new Set(rows.map((r) => r.id));
}

export type OpenCount = { source: Source; portal: string | null; portalName: string | null; n: number };

/** Ile czeka, w podziale na rodzaj i portal. Jedno zapytanie na wejście (menu, pulpit i skrzynka biorą to samo). */
export const loadOpenCounts = cache(async (): Promise<OpenCount[]> =>
  query<OpenCount>(
    `select z.source, z.portal, ${portalLabelSql()} as "portalName", count(*)::int as n
       from geo.v_zgloszenia z left join geo.portals p on p.slug = z.portal
      where ${OPEN} group by z.source, z.portal, ${portalLabelSql()}, p.sort_order order by p.sort_order nulls last`,
  ),
);

/** Liczba do czerwonego licznika. Błąd (np. brak migracji) nie może wywrócić menu, więc wtedy 0. */
export async function countOpen(): Promise<number> {
  try {
    return (await loadOpenCounts()).reduce((s, r) => s + r.n, 0);
  } catch {
    return 0;
  }
}

export async function setZgloszenieStatus(source: Source, id: string, status: string, actor: string): Promise<boolean> {
  const rows = await query<{ ok: boolean }>(`select geo.set_zgloszenie_status($1, $2, $3, $4) as ok`, [source, id, status, actor]);
  return rows[0]?.ok === true;
}

/** Rezerwuje zgłoszenia, o których nie było jeszcze maila. Równoległa kopia aplikacji dostanie wtedy pustą listę. */
export async function claimUnmailed(limit = 100): Promise<(MailItem & { id: string })[]> {
  return query<MailItem & { id: string }>(
    `with fresh as (
       select z.source, z.id from geo.v_zgloszenia z
        where z.status = 'new' and not exists (select 1 from geo.zgloszenia_mail m where m.source = z.source and m.id = z.id)
        order by z.created_at desc limit $1
     ), taken as (
       insert into geo.zgloszenia_mail (source, id) select source, id from fresh on conflict do nothing returning source, id
     )
     select z.source, z.id, z.kind, ${portalLabelSql()} as "portalName", z.firm_name as "firmName", z.city_name as "cityName",
            p.url as "portalUrl", z.firm_path as "firmPath", z.message
       from taken t join geo.v_zgloszenia z on z.source = t.source and z.id = t.id left join geo.portals p on p.slug = z.portal
      order by z.created_at desc`,
    [limit],
  );
}

/** Wysyłka się nie udała: zwalnia rezerwację, żeby następna próba objęła te same zgłoszenia. */
export async function releaseUnmailed(items: { source: Source; id: string }[]): Promise<void> {
  await query(
    `delete from geo.zgloszenia_mail m using unnest($1::text[], $2::uuid[]) as x(source, id) where m.source = x.source and m.id = x.id`,
    [items.map((i) => i.source), items.map((i) => i.id)],
  );
}
