import type { ActivityUnit } from "./activity";
import { query } from "./db";

/** Zapytania strony "Harmonogram" (db/geo/0011). Tylko odczyt, bez płatnych zapytań. */

export const MIGRATION_0011_HINT =
  "Ta strona wymaga migracji db/geo/0011_activity.sql (właściciel bazy: npm run migrate w apps/geo z GEO_MIGRATE_URL).";

export type ActivityRow = {
  bucket: string;
  /** Slug portalu, gdy rozbijamy na portale; inaczej pusty. */
  portal: string;
  turns: number;
  written: number;
  descriptions: number;
  published: number;
  newDomains: number;
  calls: number;
  runs: number;
  failed: number;
};

/**
 * Co się działo: godzina po godzinie (48 godzin) albo dzień po dniu (30 dni), czas tajski. Tury Claude (claude_session)
 * są wspólne dla wszystkich portali, więc przy filtrze po portalu ich nie liczymy.
 */
export async function loadActivity(unit: ActivityUnit, portal: string | null, byPortal = false): Promise<ActivityRow[]> {
  const format = unit === "hour" ? "YYYY-MM-DD HH24:00" : "YYYY-MM-DD";
  const span = unit === "hour" ? "47 hours" : "29 days";
  return query<ActivityRow>(
    `with ev as (
       select to_char(hour at time zone 'Asia/Bangkok', $1) as bucket, slug,
              0 as turns, 0 as written, descriptions, published, new_domains, 0 as calls, 0 as runs, 0 as failed
         from geo.v_activity_hourly
        where hour >= date_trunc('hour', now() - $2::interval) and ($3::text is null or slug = $3)
       union all
       select to_char(started_at at time zone 'Asia/Bangkok', $1),
              case when stage = 'claude_session' then 'wszystkie' else coalesce(vertical, 'nieruchomosci') end,
              (stage = 'claude_session')::int,
              case when stage = 'claude_session' then coalesce((counts->>'described')::int, 0) else 0 end,
              0, 0, 0,
              coalesce((counts->>'litescrape_calls')::int, 0),
              (stage <> 'claude_session')::int,
              (status = 'failed' and coalesce((counts->>'time_limit')::int, 0) = 0)::int
         from geo.v_pipeline_runs
        where started_at >= date_trunc('hour', now() - $2::interval)
          and ($3::text is null or (stage <> 'claude_session' and coalesce(vertical, 'nieruchomosci') = $3))
     )
     select bucket, case when $4::boolean then slug else '' end as portal,
            sum(turns)::int as turns, sum(written)::int as written, sum(descriptions)::int as descriptions,
            sum(published)::int as published, sum(new_domains)::int as "newDomains", sum(calls)::int as calls,
            sum(runs)::int as runs, sum(failed)::int as failed
       from ev
      group by 1, 2
      order by 1 desc, 2`,
    [format, span, portal, byPortal],
  );
}

export type PortalMatrixRow = {
  slug: string;
  name: string;
  published: number;
  pending: number;
  lastSearch: Date | null;
  lastDescribed: Date | null;
  newDomains24h: number;
  descriptions24h: number;
  published24h: number;
  calls24h: number;
};

/** Każdy portal: kiedy ostatnio szukał i dostał opis, ile czeka, ile jest na stronie i co przybyło w ostatniej dobie. */
export async function loadPortalMatrix(): Promise<PortalMatrixRow[]> {
  return query<PortalMatrixRow>(
    `with a as (
       select slug, sum(new_domains)::int as nd, sum(descriptions)::int as ds, sum(published)::int as pb
         from geo.v_activity_hourly where hour >= date_trunc('hour', now() - interval '23 hours') group by 1
     ), r as (
       select coalesce(vertical, 'nieruchomosci') as slug,
              max(started_at) filter (where stage in ('search', 'discover')) as last_search,
              coalesce(sum((counts->>'litescrape_calls')::int) filter (where started_at > now() - interval '24 hours'), 0)::int as c24
         from geo.v_pipeline_runs where started_at > now() - interval '7 days' and stage <> 'claude_session' group by 1
     )
     select s.slug, coalesce(nullif(p.domain, ''), p.name, s.vertical_name) as name, s.listings_published::int as published,
            coalesce(q.describe_pending, 0)::int as pending, r.last_search as "lastSearch", q.last_described_at as "lastDescribed",
            coalesce(a.nd, 0) as "newDomains24h", coalesce(a.ds, 0) as "descriptions24h", coalesce(a.pb, 0) as "published24h",
            coalesce(r.c24, 0) as "calls24h"
       from geo.v_portal_stats s
       left join geo.portals p on p.slug = s.slug
       left join geo.v_automat_queue q on q.vertical = s.slug
       left join a on a.slug = s.slug
       left join r on r.slug = s.slug
      order by coalesce(p.sort_order, 999), s.slug`,
  );
}

export type SkippedRow = { at: Date; slug: string; firm: string; host: string | null; code: string; reason: string };

/** Firmy, z których nie powstał opis, najnowsze na górze (30 dni). */
export async function loadSkipped(portal: string | null): Promise<SkippedRow[]> {
  return query<SkippedRow>(
    `select at, slug, firm, host, code, reason from geo.v_skipped
      where at > now() - interval '30 days' and ($1::text is null or slug = $1)
      order by at desc limit 10000`,
    [portal],
  );
}
