import { brandScope, domainScope, listingScope, usesVerticalCities } from "./admin-scope";
import { query } from "./db";
import { verticalIdSql } from "./vertical-scope";

export type AutomatStatus = {
  citiesTotal: number;
  citiesSearched: number;
  citiesQueued: number;
  nextCities: string[];
  lastSearched: { name: string; at: Date } | null;
  bundlesWaiting: number;
  foundLast7: number;
  publishedLast7: number;
  published: number;
  preparing: number;
  funnel: { toCheck: number; agencies: number; confirmed: number; unconfirmed: number; rejected: number };
};

export async function getAutomatStatus(): Promise<AutomatStatus> {
  // Kolejka miast: nieruchomości w cities.*, pozostałe branże w vertical_cities (tylko miasta tej branży).
  const cityFrom = usesVerticalCities()
    ? `vertical_cities c join cities cc on cc.id = c.city_id where c.vertical_id = ${verticalIdSql()}`
    : "cities c where true";
  const cityName = usesVerticalCities() ? "cc.name" : "c.name";
  const [cities, next, last, other, funnel] = await Promise.all([
    query<{ total: number; searched: number; queued: number }>(
      `select count(*)::int as total, count(c.last_searched_at)::int as searched,
              count(*) filter (where c.search_enabled and c.last_searched_at is null)::int as queued from ${cityFrom}`,
    ).catch(() => [{ total: 0, searched: 0, queued: 0 }]),
    query<{ name: string }>(
      `select ${cityName} as name from ${cityFrom} and c.search_enabled and c.last_searched_at is null
       order by c.search_priority nulls last, ${cityName} limit 5`,
    ).catch(() => []),
    query<{ name: string; at: Date }>(
      `select ${cityName} as name, c.last_searched_at as at from ${cityFrom} and c.last_searched_at is not null
       order by c.last_searched_at desc limit 1`,
    ).catch(() => []),
    query<{ bundles: number; found7: number; pub7: number; published: number; preparing: number }>(
      `select (select count(*)::int from queue_items qi where qi.type = 'describe' and qi.status = 'pending'
                 and ((qi.brand_id is not null and ${brandScope("qi.brand_id")})
                   or (qi.brand_id is null and exists (select 1 from domains d where d.id = qi.domain_id and ${domainScope("d")})))) as bundles,
              (select count(*)::int from domains d where ${domainScope("d")} and d.first_seen_at > now() - interval '7 days') as found7,
              (select count(*)::int from listings l where ${listingScope("l")} and l.status = 'published' and l.published_at > now() - interval '7 days') as pub7,
              (select count(*)::int from listings l where ${listingScope("l")} and l.status = 'published') as published,
              (select count(*)::int from listings l where ${listingScope("l")} and l.status in ('candidate', 'needs_review', 'verified')) as preparing`,
    ),
    query<{ toCheck: number; agencies: number; confirmed: number; unconfirmed: number; rejected: number }>(
      `select count(*) filter (where verification_status = 'candidate')::int as "toCheck",
              count(*) filter (where classification = 'official')::int as agencies,
              count(*) filter (where verification_status in ('verified', 'probable'))::int as confirmed,
              count(*) filter (where verification_status = 'needs_review')::int as unconfirmed,
              count(*) filter (where verification_status = 'rejected')::int as rejected
       from domains d where ${domainScope("d")}`,
    ).catch(() => []),
  ]);
  const c = cities[0] ?? { total: 0, searched: 0, queued: 0 };
  const o = other[0];
  return {
    citiesTotal: c.total,
    citiesSearched: c.searched,
    citiesQueued: c.queued,
    nextCities: next.map((n) => n.name),
    lastSearched: last[0] ?? null,
    bundlesWaiting: o?.bundles ?? 0,
    foundLast7: o?.found7 ?? 0,
    publishedLast7: o?.pub7 ?? 0,
    published: o?.published ?? 0,
    preparing: o?.preparing ?? 0,
    funnel: funnel[0] ?? { toCheck: 0, agencies: 0, confirmed: 0, unconfirmed: 0, rejected: 0 },
  };
}

/** Godzina z harmonogramu GitHub Actions (UTC) w czasie polskim, dla dzisiejszej daty (zimą +1, latem +2). */
export function warsawTime(hourUtc: number, minute: number): string {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hourUtc, minute));
  return d.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" });
}
