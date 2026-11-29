import type { StatusRun } from "./automat-status";
import { query } from "./db";

/** Domeny, których dotyczył przebieg: do 4 przykładów i liczba wszystkich. Liczone po godzinach z przebiegu i portalu. */
export type RunItems = { total: number; hosts: string[] };

const REAL_ESTATE = "nieruchomosci";

/** Kroki, dla których umiemy wskazać domeny (reszta pokazuje kreskę). */
export const RUN_ITEM_STAGES = ["search", "discover", "discover-queue", "probe", "verify", "reverify", "crawl_deep", "offers", "publish", "publish_ready", "bundle", "import"];

export async function loadRunItems(runs: StatusRun[]): Promise<Record<string, RunItems>> {
  if (!runs.length) return {};
  const input = JSON.stringify(
    runs.map((r) => ({ id: r.id, stage: r.stage, vertical: r.vertical ?? REAL_ESTATE, started: r.startedAt.toISOString(), finished: (r.finishedAt ?? new Date()).toISOString() })),
  );
  const rows = await query<{ id: string; total: number; hosts: string[] }>(
    `with r as (
       select id, stage, vertical, started - interval '2 seconds' as a, finished + interval '2 seconds' as b
         from jsonb_to_recordset($1::jsonb) as x(id text, stage text, vertical text, started timestamptz, finished timestamptz)
     ), d as (
       select d.*, coalesce(v.slug, 'nieruchomosci') as slug from public.domains d left join public.verticals v on v.id = d.vertical_id
     ), items as (
       select r.id, d.host from r join d on d.slug = r.vertical and d.first_seen_at between r.a and r.b where r.stage in ('search', 'discover', 'discover-queue')
       union all
       select r.id, d.host from r join d on d.slug = r.vertical and d.last_checked_at between r.a and r.b where r.stage in ('probe', 'verify')
       union all
       select r.id, d.host from r join d on d.slug = r.vertical and d.reverified_at between r.a and r.b where r.stage = 'reverify'
       union all
       select r.id, d.host from r join d on d.slug = r.vertical and d.deep_crawled_at between r.a and r.b where r.stage = 'crawl_deep'
       union all
       select r.id, d.host from r join d on d.slug = r.vertical and d.offers_checked_at between r.a and r.b where r.stage = 'offers'
       union all
       select r.id, coalesce(d.host, b.name) from r
         join public.verticals v on v.slug = r.vertical
         join public.listings l on l.vertical_id = v.id and l.published_at between r.a and r.b
         join public.brands b on b.id = l.brand_id
         left join public.domains d on d.brand_id = l.brand_id
        where r.stage in ('publish', 'publish_ready')
       union all
       select r.id, d.host from r
         join geo.v_queue_events q on q.type = 'describe' and q.created_at between r.a and r.b
         join d on (d.id = q.domain_id or (q.domain_id is null and d.brand_id = q.brand_id)) and d.slug = r.vertical
        where r.stage = 'bundle'
       union all
       select r.id, d.host from r
         join geo.v_queue_events q on q.type = 'describe' and q.status in ('done', 'rejected') and q.updated_at between r.a and r.b
         join d on (d.id = q.domain_id or (q.domain_id is null and d.brand_id = q.brand_id)) and d.slug = r.vertical
        where r.stage = 'import'
     )
     select id, count(distinct host)::int as total, (array_agg(distinct host))[1:4] as hosts from items where host is not null group by id`,
    [input],
  );
  return Object.fromEntries(rows.map((r) => [r.id, { total: r.total, hosts: r.hosts }]));
}
