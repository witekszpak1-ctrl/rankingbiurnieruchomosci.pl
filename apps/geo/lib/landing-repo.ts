import { unstable_cache } from "next/cache";

import { AUDIT_INDUSTRY, MEASUREMENT_WINDOW_DAYS, loadCityMeasurements } from "./audit-repo";
import { query } from "./db";
import { fillDays } from "./admin-stats";
import { LIVE_DAYS, buildExample, type DailyAnswers, type EngineShare, type LandingExample, type LandingLive, type LandingStats, type SourceShare } from "./landing";

/**
 * Dane strony głównej: liczby z biblioteki pomiarów i przykład jednego miasta. Tylko odczyt, bez zapytań do
 * dostawców AI. Gdy baza jest niedostępna, zwraca null i strona pokazuje neutralną ilustrację bez liczb.
 */

/** `demo` = liczby przykładowe, tylko w podglądzie lokalnym bez bazy (lib/landing-demo.ts), nigdy na produkcji. */
export type LandingData = { stats: LandingStats; example: LandingExample | null; live: LandingLive | null; demo?: boolean };

/** Ostatnie LIVE_DAYS dni (czas polski): odpowiedzi dzień po dniu, według asystenta i cytowane strony. Błąd = null. */
async function loadLive(): Promise<LandingLive | null> {
  try {
    const inWindow = `m.status = 'done' and m.measured_at > now() - make_interval(days => $1)`;
    const [daily, engines, sources, today] = await Promise.all([
      query<DailyAnswers>(
        `select to_char((m.measured_at at time zone 'Europe/Warsaw')::date, 'YYYY-MM-DD') as day, count(*)::int as count
           from geo.measurements m where ${inWindow} group by 1 order by 1`,
        [LIVE_DAYS],
      ),
      query<EngineShare>(
        `select m.platform, count(*)::int as answers,
                count(*) filter (where exists (select 1 from geo.mentions n
                                                where n.measurement_id = m.id and n.brand_id is not null and not n.weak))::int as "withFirm"
           from geo.measurements m where ${inWindow} group by 1 order by 2 desc`,
        [LIVE_DAYS],
      ),
      query<SourceShare>(
        `select c.domain, count(distinct c.measurement_id)::int as answers
           from geo.citations c join geo.measurements m on m.id = c.measurement_id
          where ${inWindow} group by 1 order by 2 desc, 1 limit 6`,
        [LIVE_DAYS],
      ),
      query<{ d: string }>(`select to_char((now() at time zone 'Europe/Warsaw')::date, 'YYYY-MM-DD') as d`),
    ]);
    const total = engines.reduce((s, e) => s + e.answers, 0);
    return { days: LIVE_DAYS, total, daily: fillDays(daily, today[0]?.d ?? new Date().toISOString().slice(0, 10), LIVE_DAYS), engines, sources };
  } catch {
    return null;
  }
}

async function load(): Promise<LandingData> {
  const [s] = await query<LandingStats>(
    `select (select count(*) from geo.measurements where status = 'done')::int as answers,
            (select count(distinct lower(p.city)) from geo.measurements m join geo.prompts p on p.id = m.prompt_id
              where m.status = 'done' and p.city is not null)::int as cities,
            (select count(distinct brand_id) from geo.mentions where brand_id is not null)::int as companies,
            (select count(distinct platform) from geo.measurements where status = 'done')::int as platforms`,
  );
  // Miasto z największą liczbą gotowych pomiarów w oknie audytu (te same pomiary, które widzi audyt).
  const cities = await query<{ name: string; slug: string }>(
    `select c.name, c.slug
       from public.cities c
       join geo.prompts p on lower(p.city) = lower(c.name) and p.industry = $1
       join geo.measurements m on m.prompt_id = p.id and m.status = 'done' and m.measured_at > now() - make_interval(days => $2)
      group by c.name, c.slug
      order by count(*) desc, c.name
      limit 1`,
    [AUDIT_INDUSTRY, MEASUREMENT_WINDOW_DAYS],
  );
  let example: LandingExample | null = null;
  if (cities[0]) {
    const measurements = await loadCityMeasurements(cities[0].name);
    const ids = [...new Set(measurements.flatMap((m) => m.mentions.map((x) => x.brandId).filter((x): x is string => Boolean(x))))];
    const domains = ids.length
      ? await query<{ brand_id: string; host: string }>(
          `select distinct on (brand_id) brand_id, host from public.domains where brand_id = any($1::uuid[]) order by brand_id, host`,
          [ids],
        )
      : [];
    example = buildExample(cities[0], measurements, new Map(domains.map((d) => [d.brand_id, d.host.replace(/^www\./, "")])));
  }
  return { stats: s, example, live: await loadLive() };
}

const cached = unstable_cache(load, ["landing-v2"], { revalidate: 3600 });

export async function loadLanding(): Promise<LandingData | null> {
  try {
    return await cached();
  } catch {
    return null;
  }
}
