import { query } from "./db";
import { PHRASES_PER_PAGE, mergeOwn, type AnswerRow, type Firm, type OwnLink } from "./ranking-view";

/** Tylko odczyt z geo.* i public.brands. Bez zapytań do dostawców AI. */

// Najświeższy pomiar każdego pytania na każdym silniku z ostatnich $1 dni; udany ma pierwszeństwo przed błędem.
const LATEST = `
  select distinct on (m.prompt_id, m.platform)
         m.id, m.prompt_id, m.platform, m.status, m.error, m.measured_at, m.own_in_text,
         p.industry, p.text, p.city, p.region
    from geo.measurements m join geo.prompts p on p.id = m.prompt_id
   where p.service = 'ranking' and m.requested_at >= now() - make_interval(days => $1)
   order by m.prompt_id, m.platform, (m.status = 'done') desc, m.requested_at desc`;

const SHOWS_US = `(cardinality(l.own_in_text) > 0 or exists (select 1 from geo.citations c where c.measurement_id = l.id and c.is_own_portal))`;
const SHOWS_FIRM = `exists (select 1 from geo.mentions n where n.measurement_id = l.id and n.brand_id is not null)`;

export type SummaryRow = { industry: string; platform: string; done: number; failed: number; withUs: number; withFirm: number; last: Date | null };

export async function loadSummary(days: number): Promise<SummaryRow[]> {
  return query<SummaryRow>(
    `with l as (${LATEST})
     select l.industry, l.platform,
            count(*) filter (where l.status = 'done')::int as done,
            count(*) filter (where l.status = 'failed')::int as failed,
            count(*) filter (where l.status = 'done' and ${SHOWS_US})::int as "withUs",
            count(*) filter (where l.status = 'done' and ${SHOWS_FIRM})::int as "withFirm",
            max(l.measured_at) as last
       from l group by 1, 2 order by 1, 2`,
    [days],
  );
}

export type OwnRow = { measurementId: string; text: string; industry: string; platform: string; measuredAt: Date | null; sources: number; own: OwnLink[] };

/** Odpowiedzi, w których pokazuje się którykolwiek z naszych portali. */
export async function loadOwnAppearances(days: number, limit = 200): Promise<OwnRow[]> {
  const rows = await query<{ id: string; text: string; industry: string; platform: string; at: Date | null; sources: number; links: OwnLink[]; inText: string[] }>(
    `with l as (${LATEST})
     select l.id, l.text, l.industry, l.platform, l.measured_at as at,
            (select count(*) from geo.citations c where c.measurement_id = l.id)::int as sources,
            coalesce((select json_agg(json_build_object('domain', c.domain, 'position', c.position, 'url', c.url) order by c.position)
                        from geo.citations c where c.measurement_id = l.id and c.is_own_portal), '[]'::json) as links,
            l.own_in_text as "inText"
       from l where l.status = 'done' and ${SHOWS_US}
      order by l.measured_at desc limit $2`,
    [days, limit],
  );
  return rows.map((r) => ({ measurementId: r.id, text: r.text, industry: r.industry, platform: r.platform, measuredAt: r.at, sources: r.sources, own: mergeOwn(r.links, r.inText) }));
}

export type FirmRow = { name: string; answers: number; avgPosition: number; places: number };

export async function loadTopFirms(days: number, portal: string, limit = 50): Promise<FirmRow[]> {
  return query<FirmRow>(
    `with l as (${LATEST})
     select b.name, count(distinct l.id)::int as answers, round(avg(n.position), 1)::float as "avgPosition",
            count(distinct coalesce(l.city, l.region))::int as places
       from l join geo.mentions n on n.measurement_id = l.id and n.brand_id is not null
       join public.brands b on b.id = n.brand_id
      where l.status = 'done' and l.industry = $2
      group by b.id, b.name order by answers desc, "avgPosition", b.name limit $3`,
    [days, portal, limit],
  );
}

/** Jedna strona fraz portalu (województwa przed miastami) z odpowiedziami wszystkich silników. */
export async function loadAnswers(days: number, portal: string, search: string, page: number): Promise<{ rows: AnswerRow[]; phrases: number }> {
  const like = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const [total] = await query<{ n: number }>(
    `with l as (${LATEST}) select count(distinct l.prompt_id)::int as n from l where l.industry = $2 and l.text ilike $3`,
    [days, portal, like],
  );
  const rows = await query<{ promptId: string; text: string; platform: string; id: string; status: string; error: string | null; sources: number; links: OwnLink[]; inText: string[]; firms: Firm[] }>(
    `with l as (${LATEST}),
     page as (
       select l.prompt_id, bool_and(l.region is null) as is_city, min(l.text) as text
         from l where l.industry = $2 and l.text ilike $3
        group by l.prompt_id order by is_city, text limit $4 offset $5)
     select l.prompt_id as "promptId", l.text, l.platform, l.id, l.status, l.error,
            (select count(*) from geo.citations c where c.measurement_id = l.id)::int as sources,
            coalesce((select json_agg(json_build_object('domain', c.domain, 'position', c.position, 'url', c.url) order by c.position)
                        from geo.citations c where c.measurement_id = l.id and c.is_own_portal), '[]'::json) as links,
            l.own_in_text as "inText",
            coalesce((select json_agg(json_build_object('name', b.name, 'position', n.position, 'card', n.card_position) order by n.position)
                        from geo.mentions n join public.brands b on b.id = n.brand_id where n.measurement_id = l.id), '[]'::json) as firms
       from l join page on page.prompt_id = l.prompt_id
      order by page.is_city, page.text`,
    [days, portal, like, PHRASES_PER_PAGE, (page - 1) * PHRASES_PER_PAGE],
  );
  return {
    phrases: total?.n ?? 0,
    rows: rows.map((r) => ({ promptId: r.promptId, text: r.text, platform: r.platform, measurementId: r.id, status: r.status, error: r.error, sources: r.sources, own: mergeOwn(r.links, r.inText), firms: r.firms })),
  };
}
