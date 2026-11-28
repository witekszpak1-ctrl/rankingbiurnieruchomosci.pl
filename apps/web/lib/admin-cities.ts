import { domainScope, listingScope, usesVerticalCities } from "./admin-scope";
import { query } from "./db";
import { verticalIdSql } from "./vertical-scope";

export type AdminCity = {
  id: string;
  name: string;
  slug: string;
  searchEnabled: boolean;
  searchPriority: number | null;
  lastSearchedAt: Date | null;
  deep: boolean;
  deepRequestedAt: Date | null;
  published: number;
  preparing: number;
  found: number;
};

/**
 * Miasta z postępem: firmy w katalogu, w przygotowaniu, znalezione strony i data ostatniego wyszukiwania.
 * Nieruchomości: kolejka w kolumnach `cities.*` (wszystkie miasta). Pozostałe branże: kolejka `vertical_cities`
 * tej branży (tylko jej miasta), a liczby wpisów i stron tylko z tej branży.
 */
export async function listAdminCitiesWithProgress(): Promise<AdminCity[]> {
  const counts = `
            (select count(*)::int from listings l where l.city_id = c.id and ${listingScope("l")} and l.status = 'published') as published,
            (select count(*)::int from listings l where l.city_id = c.id and ${listingScope("l")}
               and l.status in ('candidate', 'needs_review', 'verified')) as preparing,
            (select count(*)::int from domains d where ${domainScope("d")} and lower(d.city_hint) = lower(c.name)) as found`;
  if (usesVerticalCities()) {
    return query<AdminCity>(
      `select c.id, c.name, c.slug, vc.search_enabled as "searchEnabled", vc.search_priority as "searchPriority",
              vc.last_searched_at as "lastSearchedAt",
              (vc.deep_search or coalesce(vc.search_priority, 999) <= 12) as deep, vc.deep_requested_at as "deepRequestedAt",
              ${counts}
       from vertical_cities vc join cities c on c.id = vc.city_id
       where vc.vertical_id = ${verticalIdSql()}
       order by vc.search_enabled desc, (vc.deep_requested_at is null), (vc.last_searched_at is not null), vc.search_priority nulls last, c.name`,
    ).catch(() => []);
  }
  return query<AdminCity>(
    `select c.id, c.name, c.slug, c.search_enabled as "searchEnabled", c.search_priority as "searchPriority",
            c.last_searched_at as "lastSearchedAt",
            (c.deep_search or coalesce(c.search_priority, 999) <= 12) as deep, c.deep_requested_at as "deepRequestedAt",
            ${counts}
     from cities c
     order by c.search_enabled desc, (c.deep_requested_at is null), (c.last_searched_at is not null), c.search_priority nulls last, c.name`,
  );
}
