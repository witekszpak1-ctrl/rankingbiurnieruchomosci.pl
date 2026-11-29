/**
 * Zapytania o ruch na widokach geo.v_traffic_daily, v_referrers_30d, v_bot_pages_30d i v_human_pages_30d (db/geo/0008:
 * kolumna `portal`) oraz filtr portalu z adresu. Czyste funkcje bez dostępu do bazy, więc da się je testować.
 * Slug portalu zawsze idzie parametrem zapytania, nigdy sklejonym tekstem. Bez portalu liczymy wszystkie portale razem.
 */

type Raw = Record<string, string | string[] | undefined>;

export type Built = { sql: string; params: unknown[] };

/** Wiersze sprzed migracji katalogu 0023 (bez portalu) i widoki sprzed geo 0008 dotyczą portalu nieruchomości. */
export const LEGACY_TRAFFIC_PORTAL = "nieruchomosci";

const SLUG_RE = /^[a-z0-9-]{1,60}$/;

/** Filtr portalu z parametru `portal`: znany slug albo null (wszystkie portale). Nieznana wartość = wszystkie. */
export function parsePortalFilter(raw: Raw, known: readonly string[]): string | null {
  const v = typeof raw.portal === "string" ? raw.portal.trim().toLowerCase() : "";
  return SLUG_RE.test(v) && known.includes(v) ? v : null;
}

/** Błąd Postgresa "undefined_column" (42703): widok nie ma jeszcze kolumny `portal` (migracja geo 0008 niezastosowana). */
export function isUndefinedColumn(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "42703";
}

export function trafficDailySql(days: number, portal: string | null): Built {
  const params: unknown[] = [days];
  let where = `day > (now() at time zone 'Asia/Bangkok')::date - $1::int`;
  if (portal) {
    params.push(portal);
    where += ` and portal = $2`;
  }
  return { sql: `select day::text as day, is_bot, bot, views, visitors from geo.v_traffic_daily where ${where} order by day`, params };
}

export function referrersSql(limit: number, portal: string | null): Built {
  const where = portal ? `where portal = $2` : "";
  return {
    sql: `select referrer_host, sum(views)::int as views, sum(visitors)::int as visitors from geo.v_referrers_30d ${where}
          group by referrer_host order by 2 desc, 1 limit $1`,
    params: portal ? [limit, portal] : [limit],
  };
}

export function botPagesSql(portal: string | null): Built {
  const where = portal ? `where portal = $1` : "";
  return {
    sql: `select bot, path, sum(views_7d)::int as views_7d, sum(views_30d)::int as views_30d from geo.v_bot_pages_30d ${where}
          group by bot, path order by 4 desc, 2 limit 5000`,
    params: portal ? [portal] : [],
  };
}

export function humanPagesSql(limit: number, portal: string | null): Built {
  const where = portal ? `where portal = $2` : "";
  return {
    sql: `select path, sum(views_7d)::int as views_7d, sum(views_30d)::int as views_30d from geo.v_human_pages_30d ${where}
          group by path order by 3 desc, 1 limit $1`,
    params: portal ? [limit, portal] : [limit],
  };
}

/** Ludzie i boty z 30 dni per portal (kafle w przeglądzie). */
export function trafficByPortalSql(): Built {
  return {
    sql: `select portal,
                 coalesce(sum(views) filter (where not is_bot), 0)::int as human_views,
                 coalesce(sum(views) filter (where is_bot), 0)::int as bot_views
            from geo.v_traffic_daily
           where day > (now() at time zone 'Asia/Bangkok')::date - 30
           group by portal order by portal`,
    params: [],
  };
}
