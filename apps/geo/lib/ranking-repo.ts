import { query } from "./db";
import { ALL_PORTALS, PHRASES_PER_PAGE, mergeFirms, mergeOwn, type AnswerRow, type Filters, type Firm, type Kind, type OwnLink, type Show } from "./ranking-view";

/** Odczyt wyników z geo.* i public.brands oraz zapis fraz pomiaru. Bez zapytań do dostawców AI. */

const TODAY = `(now() at time zone 'Asia/Bangkok')::date`;
const DAY = (col: string) => `(${col} at time zone 'Asia/Bangkok')::date`;
const KIND = `case when p.region is not null then 'wojewodztwo' when coalesce(p.city, '') <> '' then 'miasto' else 'ogolna' end`;
const HAS_SITE = `(cardinality(m.own_in_text) > 0 or exists (select 1 from geo.citations c where c.measurement_id = m.id and c.is_own_portal))`;
// "Nasza firma" liczy się tylko przy pewnym trafieniu: ogólne nazwy ("Biuro Sprzedaży") mają weak = true.
const HAS_FIRM = `exists (select 1 from geo.mentions n where n.measurement_id = m.id and n.brand_id is not null and not n.weak)`;
const HAS_FIRM_WWW = `exists (select 1 from geo.mentions n where n.measurement_id = m.id and n.brand_id is not null and not n.weak and n.match_method = 'domain')`;

/** Parametry $1..$4 wspólne dla zapytań: okres w dniach, portal ('' = wszystkie), silnik, rodzaj frazy. */
function baseParams(f: Filters): unknown[] {
  return [f.days, f.portal === ALL_PORTALS ? "" : f.portal, f.engine, f.kind];
}

// Najświeższy pomiar każdego pytania na każdym silniku z ostatnich $1 dni (kalendarzowych, czas tajski);
// udany ma pierwszeństwo przed błędem.
const LATEST = `
  select distinct on (m.prompt_id, m.platform)
         m.id, m.prompt_id, m.platform, m.status, m.error, m.measured_at, m.own_in_text,
         p.industry, p.text, p.city, p.region, ${KIND} as kind
    from geo.measurements m join geo.prompts p on p.id = m.prompt_id
   where p.service = 'ranking' and ${DAY("m.requested_at")} > ${TODAY} - $1::int
     and ($2::text = '' or p.industry = $2) and ($3::text = '' or m.platform = $3) and ($4::text = '' or ${KIND} = $4)
   order by m.prompt_id, m.platform, (m.status = 'done') desc, m.requested_at desc`;

const FLAGS = `
  with l as (${LATEST}),
  f as (
    select m.*, ${HAS_SITE} as site, ${HAS_FIRM} as firm, ${HAS_FIRM_WWW} as firm_www,
           (select min(c.position) from geo.citations c where c.measurement_id = m.id and c.is_own_portal) as link
      from l m
  )`;

const COUNTS = `
  count(*) filter (where status = 'done')::int as done,
  count(*) filter (where status = 'failed' and coalesce(error, '') not like '%no_ai_answer%')::int as failed,
  count(*) filter (where status = 'done' and site)::int as "withSite",
  count(*) filter (where status = 'done' and link is not null)::int as "withLink",
  count(*) filter (where status = 'done' and firm)::int as "withFirm",
  count(*) filter (where status = 'done' and firm_www)::int as "withFirmWww",
  (avg(link) filter (where status = 'done'))::float as "avgLink",
  max(measured_at) as last`;

export type Totals = { done: number; failed: number; withSite: number; withLink: number; withFirm: number; withFirmWww: number; avgLink: number | null; last: Date | null };
export type GroupTotals = Totals & { key: string };

export async function loadTotals(f: Filters): Promise<Totals> {
  const [row] = await query<Totals>(`${FLAGS} select ${COUNTS} from f`, baseParams(f));
  return row;
}

/** Te same liczby w podziale na silnik albo portal. */
export async function loadBreakdown(f: Filters, by: "platform" | "industry"): Promise<GroupTotals[]> {
  const column = by === "platform" ? "platform" : "industry";
  return query<GroupTotals>(`${FLAGS} select ${column} as key, ${COUNTS} from f group by 1 order by "withSite" desc, "withFirm" desc, 1`, baseParams(f));
}

export type TrendRow = { day: string; total: number; site: number; firm: number };

/**
 * Dzień po dniu (czas tajski), do 30 dni wstecz od dziś, nie wcześniej niż pierwszy pomiar: stan z danego dnia to
 * najświeższa udana odpowiedź na każde pytanie i silnik z ostatnich $1 dni, więc ostatni punkt zgadza się z kaflami.
 */
export async function loadTrend(f: Filters): Promise<TrendRow[]> {
  return query<TrendRow>(
    `with base as (
       select m.prompt_id, m.platform, m.measured_at, ${DAY("m.measured_at")} as day,
              ${HAS_SITE} as site, ${HAS_FIRM} as firm
         from geo.measurements m join geo.prompts p on p.id = m.prompt_id
        where p.service = 'ranking' and m.status = 'done' and ${DAY("m.measured_at")} > ${TODAY} - 29 - $1::int
          and ($2::text = '' or p.industry = $2) and ($3::text = '' or m.platform = $3) and ($4::text = '' or ${KIND} = $4)
     ),
     days as (
       select d::date as day
         from generate_series(greatest(${TODAY} - 29, (select min(day) from base)), ${TODAY}, interval '1 day') d
        where exists (select 1 from base)
     ),
     state as (
       select distinct on (d.day, b.prompt_id, b.platform) d.day, b.site, b.firm
         from days d join base b on b.day <= d.day and b.day > d.day - $1::int
        order by d.day, b.prompt_id, b.platform, b.measured_at desc
     )
     select to_char(state.day, 'YYYY-MM-DD') as day, count(*)::int as total,
            count(*) filter (where site)::int as site, count(*) filter (where firm)::int as firm
       from state group by state.day order by state.day`,
    baseParams(f),
  );
}

const ANSWER_COLUMNS = `
  f.prompt_id as "promptId", f.text, f.industry, f.kind, f.platform, f.id as "measurementId", f.status, f.error,
  (select count(*) from geo.citations c where c.measurement_id = f.id)::int as sources,
  coalesce((select json_agg(json_build_object('domain', c.domain, 'position', c.position, 'url', c.url) order by c.position)
              from geo.citations c where c.measurement_id = f.id and c.is_own_portal), '[]'::json) as links,
  f.own_in_text as "inText",
  coalesce((select json_agg(json_build_object('name', b.name, 'position', n.position, 'card', n.card_position,
                                              'verified', coalesce(n.match_method = 'domain', false)) order by n.position)
              from geo.mentions n join public.brands b on b.id = n.brand_id
             where n.measurement_id = f.id and not n.weak), '[]'::json) as firms`;

type RawAnswer = Omit<AnswerRow, "own" | "firms"> & { links: OwnLink[]; inText: string[]; firms: Firm[] };

function toAnswer({ links, inText, firms, ...rest }: RawAnswer): AnswerRow {
  return { ...rest, own: mergeOwn(links, inText), firms: mergeFirms(firms) };
}

// To samo co firmKey w ranking-view: bez słów "biuro", "nieruchomości", "agencja" i znaków przestankowych.
const FIRM_KEY = `coalesce(nullif(btrim(regexp_replace(regexp_replace(regexp_replace(lower(b.name), '[^[:alnum:]]+', ' ', 'g'),
  '\\y(biuro|nieruchomości|nieruchomosci|agencja|obrotu)\\y', '', 'g'), ' +', ' ', 'g')), ''), lower(b.name))`;

// Stały zestaw warunków (wartość z adresu wybiera tylko spośród nich).
const SHOW_SQL: Record<Show, string> = { nasze: "(site or firm)", strona: "site", firmy: "firm", wszystkie: "true" };

/** Strona fraz, w których coś się pokazało (według f.show), z odpowiedziami wszystkich silników. */
export async function loadAnswers(f: Filters): Promise<{ rows: AnswerRow[]; phrases: number }> {
  const like = `%${f.search.replace(/[\\%_]/g, "\\$&")}%`;
  const matching = `
    matching as (
      select prompt_id, min(kind) as kind, min(text) as text, bool_or(status = 'done' and site) as site
        from f
       where text ilike $5
       group by prompt_id
      having bool_or(status = 'done' and ${SHOW_SQL[f.show]})
    )`;
  const [total] = await query<{ n: number }>(`${FLAGS}, ${matching} select count(*)::int as n from matching`, [...baseParams(f), like]);
  const rows = await query<RawAnswer>(
    `${FLAGS}, ${matching},
     page as (
       select prompt_id, row_number() over (order by site desc, case kind when 'ogolna' then 0 when 'wojewodztwo' then 1 else 2 end, text) as ord
         from matching order by ord limit $6 offset $7
     )
     select ${ANSWER_COLUMNS} from f join page on page.prompt_id = f.prompt_id order by page.ord`,
    [...baseParams(f), like, PHRASES_PER_PAGE, (f.page - 1) * PHRASES_PER_PAGE],
  );
  return { phrases: total?.n ?? 0, rows: rows.map(toAnswer) };
}

/** Odpowiedzi na frazy ogólne (bez względu na filtr rodzaju). */
export async function loadGeneralAnswers(f: Filters): Promise<AnswerRow[]> {
  const rows = await query<RawAnswer>(`${FLAGS} select ${ANSWER_COLUMNS} from f`, baseParams({ ...f, kind: "ogolna" }));
  return rows.map(toAnswer);
}

export type FirmRow = { name: string; industry: string; answers: number; verified: number; places: number };

/** Nasze firmy (z katalogu), które AI wymienia najczęściej. */
export async function loadTopFirms(f: Filters, limit = 15): Promise<FirmRow[]> {
  return query<FirmRow>(
    `${FLAGS}
     select min(b.name) as name, min(f.industry) as industry, count(distinct f.id)::int as answers,
            count(distinct f.id) filter (where n.match_method = 'domain')::int as verified,
            count(distinct coalesce(nullif(f.city, ''), f.region, 'ogólne'))::int as places
       from f join geo.mentions n on n.measurement_id = f.id and n.brand_id is not null and not n.weak
       join public.brands b on b.id = n.brand_id
      where f.status = 'done'
      group by ${FIRM_KEY} order by answers desc, verified desc, name limit $5`,
    [...baseParams(f), limit],
  );
}

export type CitedRow = { name: string; answers: number };

/** Które nasze podstrony AI linkuje najczęściej (bez parametrów typu utm_source). */
export async function loadOwnPages(f: Filters, limit = 12): Promise<CitedRow[]> {
  return query<CitedRow>(
    `${FLAGS}
     select rtrim(regexp_replace(c.url, '^https?://(www\\.)?|[?#].*$', '', 'g'), '/') as name, count(distinct f.id)::int as answers
       from f join geo.citations c on c.measurement_id = f.id and c.is_own_portal
      where f.status = 'done'
      group by 1 order by 2 desc, 1 limit $5`,
    [...baseParams(f), limit],
  );
}

/** Obce strony cytowane w tych samych odpowiedziach. */
export async function loadOtherDomains(f: Filters, limit = 20): Promise<CitedRow[]> {
  return query<CitedRow>(
    `${FLAGS}
     select c.domain as name, count(distinct f.id)::int as answers
       from f join geo.citations c on c.measurement_id = f.id and not c.is_own_portal
      where f.status = 'done'
      group by 1 order by 2 desc, 1 limit $5`,
    [...baseParams(f), limit],
  );
}

// ===== Frazy pomiaru =====

export type PhraseRow = { id: string; industry: string; kind: Kind; template: string; everyDays: number; active: boolean };

export async function listPhrases(industry: string): Promise<PhraseRow[]> {
  return query<PhraseRow>(
    `select id::text as id, industry, kind, template, every_days as "everyDays", active
       from geo.ranking_phrases
      where ($1::text = '' or industry = $1)
      order by industry, case kind when 'ogolna' then 0 when 'wojewodztwo' then 1 else 2 end, id`,
    [industry],
  );
}

/** Ile miast ma już pytania pomiaru w każdym portalu (do szacunku kosztu fraz miejskich). */
export async function loadCityCounts(): Promise<Record<string, number>> {
  const rows = await query<{ industry: string; n: number }>(
    `select industry, count(distinct city)::int as n from geo.prompts where service = 'ranking' and coalesce(city, '') <> '' group by 1`,
  );
  return Object.fromEntries(rows.map((r) => [r.industry, r.n]));
}

type PhraseValues = { industry: string; kind: Kind; template: string; everyDays: number };

/** Zwraca false, gdy taka fraza już jest. */
export async function insertPhrase(p: PhraseValues): Promise<boolean> {
  const rows = await query(
    `insert into geo.ranking_phrases (industry, kind, template, every_days) values ($1, $2, $3, $4)
     on conflict (industry, kind, template) do nothing returning id`,
    [p.industry, p.kind, p.template, p.everyDays],
  );
  return rows.length > 0;
}

export async function updatePhrase(id: string, p: PhraseValues): Promise<boolean> {
  const rows = await query(
    `update geo.ranking_phrases set kind = $3, template = $4, every_days = $5, updated_at = now()
      where id = $1::bigint and industry = $2 returning id`,
    [id, p.industry, p.kind, p.template, p.everyDays],
  );
  return rows.length > 0;
}

export async function setPhraseActive(id: string, active: boolean): Promise<boolean> {
  const rows = await query(`update geo.ranking_phrases set active = $2, updated_at = now() where id = $1::bigint returning id`, [id, active]);
  return rows.length > 0;
}

export async function deletePhrase(id: string): Promise<boolean> {
  const rows = await query(`delete from geo.ranking_phrases where id = $1::bigint returning id`, [id]);
  return rows.length > 0;
}

// ===== Zużycie dostawców =====

export type DailyUsage = { day: string; provider: string; calls: number; failed: number; usd: number };
export type EngineUsage = { platform: string; provider: string; calls: number; done: number; failed: number; usd: number };

// Koszt: zapisany przez robota; dla starszych wierszy bez kwoty stawka dostawcy (płaci się za udane pytanie).
const COST = `coalesce(nullif(m.cost_usd, 0), case when m.status <> 'done' then 0 when m.provider = 'dataforseo' then 0.0012
                       when m.provider = 'litescrape' then 0.00015 else 0 end)`;

/** Pytania pomiaru AI dzień po dniu (czas tajski) według dostawcy. */
export async function loadDailyUsage(days = 30): Promise<DailyUsage[]> {
  return query<DailyUsage>(
    `select to_char(${DAY("m.requested_at")}, 'YYYY-MM-DD') as day, m.provider,
            count(*)::int as calls, count(*) filter (where m.status = 'failed')::int as failed,
            coalesce(sum(${COST}), 0)::float as usd
       from geo.measurements m
      where ${DAY("m.requested_at")} > ${TODAY} - $1::int
      group by 1, 2 order by 1 desc, 2`,
    [days],
  );
}

export async function loadEngineUsage(days = 30): Promise<EngineUsage[]> {
  return query<EngineUsage>(
    `select m.platform, m.provider, count(*)::int as calls,
            count(*) filter (where m.status = 'done')::int as done,
            count(*) filter (where m.status = 'failed')::int as failed,
            coalesce(sum(${COST}), 0)::float as usd
       from geo.measurements m
      where ${DAY("m.requested_at")} > ${TODAY} - $1::int
      group by 1, 2 order by calls desc, 1`,
    [days],
  );
}

/** Wszystkie zapytania LiteScrape robota (nie tylko pomiar AI): spadek salda między próbkami, po dniach. */
export async function loadLiteScrapeDaily(days = 30): Promise<{ day: string; used: number }[]> {
  return query<{ day: string; used: number }>(
    `select to_char(${DAY("checked_at")}, 'YYYY-MM-DD') as day, sum(greatest(prev - remaining, 0))::int as used
       from (select checked_at, remaining, lag(remaining) over (order by checked_at) as prev
               from geo.provider_balance where service = 'litescrape' and checked_at > now() - make_interval(days => $1::int + 1)) s
      where prev is not null and ${DAY("checked_at")} > ${TODAY} - $1::int
      group by 1 order by 1 desc`,
    [days],
  );
}

export type DfsBalance = { usd: number; checkedAt: Date };

export async function loadDataForSeoBalance(): Promise<DfsBalance | null> {
  const [row] = await query<DfsBalance>(
    `select amount_usd::float as usd, checked_at as "checkedAt" from geo.provider_balance
      where service = 'dataforseo' and amount_usd is not null order by checked_at desc limit 1`,
  );
  return row ?? null;
}
