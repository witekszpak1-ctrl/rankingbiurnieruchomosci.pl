import { query } from "./db";
import {
  buildCityFirms, buildCityProgress, buildDomainsCount, buildDomainsList, buildDomainStateCounts, buildFirmsCount, buildFirmsList,
  buildOffersList, buildRunsList, buildSubmissionCounts, buildSubmissionList, type DomainFilters, type FirmFilters, type RunFilters,
  type SubmissionKind,
} from "./portal-detail";

/**
 * Zapytania szczegółów portalu. Dane tylko z widoków geo.v_portal_* (db/geo/0007_portal_detail.sql), bez danych osobowych
 * i bez tabel public.*. Wszystko wyłącznie do odczytu. Przed migracją 0007 zapytania kończą się błędem, a strony pokazują
 * komunikat (`MIGRATION_0007_HINT`) przez `safely` z master-repo.
 */

export const MIGRATION_0007_HINT =
  "Widoki szczegółów portalu nie są jeszcze dostępne. Właściciel bazy musi zastosować db/geo/0007_portal_detail.sql (npm run migrate w apps/geo z GEO_MIGRATE_URL). Do tego czasu pokazujemy tylko przegląd.";

// ===== Firmy =====

export type FirmRow = {
  listingId: string; firmName: string; cityName: string; citySlug: string; status: string; listingSlug: string | null; noindex: boolean;
  createdAt: Date; publishedAt: Date | null; domainHost: string | null; domainStatus: string | null; domainScore: number | null;
  domainClassification: string | null; lastCheckedAt: Date | null; hasDescription: boolean; descriptionStatus: string | null;
  factsCount: number; pricesCount: number; offersActive: number; googleRating: number | null; googleRatingCount: number | null;
  legalForm: string | null; entityKind: string | null; vatStatus: string | null; entityStartDate: Date | null; updatedAt: Date | null;
};

type FirmSql = {
  listing_id: string; firm_name: string; city_name: string; city_slug: string; listing_status: string; listing_slug: string | null; noindex: boolean;
  created_at: Date; published_at: Date | null; domain_host: string | null; domain_status: string | null; domain_score: number | null;
  domain_classification: string | null; last_checked_at: Date | null; has_description: boolean; description_status: string | null;
  facts_count: number; prices_count: number; offers_active: number; google_rating: string | null; google_rating_count: number | null;
  legal_form: string | null; entity_kind: string | null; vat_status: string | null; entity_start_date: Date | null; updated_at: Date | null;
};

function mapFirm(r: FirmSql): FirmRow {
  return {
    listingId: r.listing_id, firmName: r.firm_name, cityName: r.city_name, citySlug: r.city_slug, status: r.listing_status, listingSlug: r.listing_slug,
    noindex: r.noindex, createdAt: r.created_at, publishedAt: r.published_at, domainHost: r.domain_host, domainStatus: r.domain_status,
    domainScore: r.domain_score, domainClassification: r.domain_classification, lastCheckedAt: r.last_checked_at, hasDescription: r.has_description,
    descriptionStatus: r.description_status, factsCount: r.facts_count, pricesCount: r.prices_count, offersActive: r.offers_active,
    googleRating: r.google_rating === null ? null : Number(r.google_rating), googleRatingCount: r.google_rating_count, legalForm: r.legal_form,
    entityKind: r.entity_kind, vatStatus: r.vat_status, entityStartDate: r.entity_start_date, updatedAt: r.updated_at,
  };
}

export async function loadFirms(slug: string, f: FirmFilters): Promise<{ rows: FirmRow[]; total: number }> {
  const list = buildFirmsList(slug, f);
  const count = buildFirmsCount(slug, f);
  const [rows, total] = await Promise.all([query<FirmSql>(list.sql, list.params), query<{ n: number }>(count.sql, count.params)]);
  return { rows: rows.map(mapFirm), total: total[0]?.n ?? 0 };
}

export async function loadFirmCities(slug: string): Promise<{ slug: string; name: string }[]> {
  return query<{ slug: string; name: string }>(
    `select city_slug as slug, min(city_name) as name from geo.v_portal_firms where vertical = $1 group by city_slug order by 2`,
    [slug],
  );
}

export type FirmDomain = {
  host: string; canonicalUrl: string | null; classification: string; verificationStatus: string; verificationScore: number | null;
  verificationReasons: string[]; classificationReasons: string[]; firstSeenAt: Date; lastCheckedAt: Date | null;
};

export type FirmDetail = { firm: FirmRow; domains: FirmDomain[]; facts: { type: string; n: number; lastObservedAt: Date | null }[] };

const asStrings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export async function loadFirm(slug: string, listingId: string): Promise<FirmDetail | null> {
  const rows = await query<FirmSql>(`select * from geo.v_portal_firms where vertical = $1 and listing_id = $2`, [slug, listingId]);
  if (!rows[0]) return null;
  const [domains, facts] = await Promise.all([
    query<{
      host: string; canonical_url: string | null; classification: string; verification_status: string; verification_score: number | null;
      verification_reasons: unknown; classification_reasons: unknown; first_seen_at: Date; last_checked_at: Date | null;
    }>(`select * from geo.v_portal_firm_domains where vertical = $1 and listing_id = $2 order by verification_score desc nulls last, host`, [slug, listingId]),
    query<{ fact_type: string; n: number; last_observed_at: Date | null }>(
      `select fact_type, n, last_observed_at from geo.v_portal_firm_facts where vertical = $1 and listing_id = $2 order by n desc, fact_type`,
      [slug, listingId],
    ),
  ]);
  return {
    firm: mapFirm(rows[0]),
    domains: domains.map((d) => ({
      host: d.host, canonicalUrl: d.canonical_url, classification: d.classification, verificationStatus: d.verification_status,
      verificationScore: d.verification_score, verificationReasons: asStrings(d.verification_reasons), classificationReasons: asStrings(d.classification_reasons),
      firstSeenAt: d.first_seen_at, lastCheckedAt: d.last_checked_at,
    })),
    facts: facts.map((x) => ({ type: x.fact_type, n: x.n, lastObservedAt: x.last_observed_at })),
  };
}

// ===== Domeny =====

export type DomainRow = {
  domainId: string; host: string; canonicalUrl: string | null; cityHint: string | null; firstSeenAt: Date; lastCheckedAt: Date | null;
  classification: string; verificationStatus: string; verificationScore: number | null; reasons: string[]; listingId: string | null;
  firmName: string | null; listingStatus: string | null; onSite: boolean; foundQuery: string | null;
};

type DomainSql = {
  domain_id: string; host: string; canonical_url: string | null; city_hint: string | null; first_seen_at: Date; last_checked_at: Date | null;
  classification: string; verification_status: string; verification_score: number | null; reasons: unknown; listing_id: string | null;
  firm_name: string | null; listing_status: string | null; on_site: boolean; found_query: string | null;
};

export async function loadDomains(slug: string, f: DomainFilters): Promise<{ rows: DomainRow[]; total: number; states: Record<string, number> }> {
  const list = buildDomainsList(slug, f);
  const count = buildDomainsCount(slug, f);
  const states = buildDomainStateCounts(slug);
  const [rows, total, st] = await Promise.all([
    query<DomainSql>(list.sql, list.params),
    query<{ n: number }>(count.sql, count.params),
    query<Record<string, number>>(states.sql, states.params),
  ]);
  return {
    rows: rows.map((r) => ({
      domainId: r.domain_id, host: r.host, canonicalUrl: r.canonical_url, cityHint: r.city_hint, firstSeenAt: r.first_seen_at, lastCheckedAt: r.last_checked_at,
      classification: r.classification, verificationStatus: r.verification_status, verificationScore: r.verification_score, reasons: asStrings(r.reasons),
      listingId: r.listing_id, firmName: r.firm_name, listingStatus: r.listing_status, onSite: r.on_site, foundQuery: r.found_query,
    })),
    total: total[0]?.n ?? 0,
    states: st[0] ?? {},
  };
}

export async function loadDomainCities(slug: string): Promise<{ city: string; n: number }[]> {
  return query<{ city: string; n: number }>(
    `select city_hint as city, count(*)::int as n from geo.v_portal_domains where vertical = $1 and city_hint is not null group by 1 order by 2 desc, 1`,
    [slug],
  );
}

// ===== Miasta =====

export type CityRow = {
  cityId: string; name: string; slug: string; searchEnabled: boolean; searchPriority: number | null; lastSearchedAt: Date | null;
  deep: boolean; deepRequestedAt: Date | null; published: number; preparing: number; found: number;
};

export async function loadCityProgress(slug: string): Promise<CityRow[]> {
  const q = buildCityProgress(slug);
  const rows = await query<{
    city_id: string; city_name: string; city_slug: string; search_enabled: boolean; search_priority: number | null; last_searched_at: Date | null;
    deep: boolean; deep_requested_at: Date | null; published: number; preparing: number; found: number;
  }>(q.sql, q.params);
  return rows.map((r) => ({
    cityId: r.city_id, name: r.city_name, slug: r.city_slug, searchEnabled: r.search_enabled, searchPriority: r.search_priority,
    lastSearchedAt: r.last_searched_at, deep: r.deep, deepRequestedAt: r.deep_requested_at, published: r.published, preparing: r.preparing, found: r.found,
  }));
}

export async function loadCityFirms(slug: string, citySlug: string): Promise<FirmRow[]> {
  const q = buildCityFirms(slug, citySlug);
  return (await query<FirmSql>(q.sql, q.params)).map(mapFirm);
}

export async function loadCityDomains(slug: string, cityName: string): Promise<DomainRow[]> {
  const rows = await query<DomainSql>(
    `select * from geo.v_portal_domains where vertical = $1 and lower(city_hint) = lower($2) order by first_seen_at desc, host limit 100`,
    [slug, cityName],
  );
  return rows.map((r) => ({
    domainId: r.domain_id, host: r.host, canonicalUrl: r.canonical_url, cityHint: r.city_hint, firstSeenAt: r.first_seen_at, lastCheckedAt: r.last_checked_at,
    classification: r.classification, verificationStatus: r.verification_status, verificationScore: r.verification_score, reasons: asStrings(r.reasons),
    listingId: r.listing_id, firmName: r.firm_name, listingStatus: r.listing_status, onSite: r.on_site, foundQuery: r.found_query,
  }));
}

// ===== Przebiegi =====

export type PortalRun = {
  id: string; stage: string; status: string; startedAt: Date; finishedAt: Date | null; counts: Record<string, unknown>; costUsd: number; error: string | null;
};

export async function loadPortalRuns(slug: string, f: RunFilters): Promise<PortalRun[]> {
  const q = buildRunsList(slug, f);
  const rows = await query<{ id: string; stage: string; status: string; started_at: Date; finished_at: Date | null; counts: Record<string, unknown>; cost_usd: string; error: string | null }>(q.sql, q.params);
  return rows.map((r) => ({ id: r.id, stage: r.stage, status: r.status, startedAt: r.started_at, finishedAt: r.finished_at, counts: r.counts ?? {}, costUsd: Number(r.cost_usd ?? 0), error: r.error }));
}

export async function loadPortalRunStages(slug: string): Promise<string[]> {
  const rows = await query<{ stage: string }>(
    `select distinct stage from geo.v_pipeline_runs where coalesce(vertical, 'nieruchomosci') = $1 and started_at > now() - interval '30 days' order by 1`,
    [slug],
  );
  return rows.map((r) => r.stage);
}

/** Najnowszy przebieg każdego etapu w branży (z 30 dni). */
export async function loadPortalLastRuns(slug: string): Promise<{ stage: string; status: string; startedAt: Date; finishedAt: Date | null }[]> {
  const rows = await query<{ stage: string; status: string; started_at: Date; finished_at: Date | null }>(
    `select distinct on (stage) stage, status, started_at, finished_at from geo.v_pipeline_runs
      where coalesce(vertical, 'nieruchomosci') = $1 and started_at > now() - interval '30 days' order by stage, started_at desc`,
    [slug],
  );
  return rows.map((r) => ({ stage: r.stage, status: r.status, startedAt: r.started_at, finishedAt: r.finished_at }));
}

export async function loadPortalSearchDaily(slug: string, days = 30): Promise<{ day: string; provider: string; queries: number; results: number; newDomains: number }[]> {
  const rows = await query<{ day: string; provider: string; queries: number; results: number; new_domains: number }>(
    `select day::text as day, provider, queries, results, new_domains from geo.v_search_daily
      where vertical = $1 and day > (now() at time zone 'UTC')::date - $2::int order by day`,
    [slug, days],
  );
  return rows.map((r) => ({ day: r.day, provider: r.provider, queries: r.queries, results: r.results, newDomains: r.new_domains }));
}

// ===== Zgłoszenia =====

export type SubmissionCount = { status: string; n: number; n30: number; lastAt: Date | null };

export async function loadSubmissionCounts(kind: SubmissionKind, slug: string): Promise<SubmissionCount[]> {
  const q = buildSubmissionCounts(kind, slug);
  const rows = await query<{ status: string; n: number; n30: number; last_at: Date | null }>(q.sql, q.params);
  return rows.map((r) => ({ status: r.status, n: r.n, n30: r.n30, lastAt: r.last_at }));
}

export type SubmissionRow = { id: string; kind: string; status: string; firmName: string | null; listingId: string | null; cityName: string | null; createdAt: Date; handledAt: Date | null };

export async function loadSubmissions(kind: SubmissionKind, slug: string, status: string): Promise<SubmissionRow[]> {
  const q = buildSubmissionList(kind, slug, status);
  const rows = await query<{ id: string; kind: string; status: string; firm_name: string | null; listing_id: string | null; city_name: string | null; created_at: Date; handled_at: Date | null }>(q.sql, q.params);
  return rows.map((r) => ({ id: r.id, kind: r.kind, status: r.status, firmName: r.firm_name, listingId: r.listing_id, cityName: r.city_name, createdAt: r.created_at, handledAt: r.handled_at }));
}

// ===== Oferty =====

export type OfferFirmRow = { domainId: string; host: string; firmName: string; listingId: string | null; cityName: string | null; checkedAt: Date | null; active: number; priced: number; lastSeenAt: Date | null };

export async function loadOfferFirms(slug: string): Promise<OfferFirmRow[]> {
  const q = buildOffersList(slug);
  const rows = await query<{ domain_id: string; host: string; firm_name: string; listing_id: string | null; city_name: string | null; offers_checked_at: Date | null; active: number; priced: number; last_seen_at: Date | null }>(q.sql, q.params);
  return rows.map((r) => ({ domainId: r.domain_id, host: r.host, firmName: r.firm_name, listingId: r.listing_id, cityName: r.city_name, checkedAt: r.offers_checked_at, active: r.active, priced: r.priced, lastSeenAt: r.last_seen_at }));
}

// ===== Przegląd =====

export type PortalCounts = {
  listings: Record<string, number>;
  domains: Record<string, number>;
  classification: Record<string, number>;
  queueProbe: number; queueVerify: number; brands: number; publishedCities: number; googleRated: number; googleAvg: number | null;
};

export async function loadPortalCounts(slug: string): Promise<PortalCounts | null> {
  const [r] = await query<Record<string, string | number | null>>(`select * from geo.v_portal_stats where slug = $1`, [slug]);
  if (!r) return null;
  // Domeny liczymy z widoku domen (pusta branża = nieruchomości), spójnie z zakładką Domeny.
  const [d] = await query<Record<string, number>>(
    `select count(*) filter (where verification_status = 'candidate')::int as candidate, count(*) filter (where verification_status = 'verified')::int as verified,
            count(*) filter (where verification_status = 'probable')::int as probable, count(*) filter (where verification_status = 'needs_review')::int as needs_review,
            count(*) filter (where verification_status = 'rejected')::int as rejected,
            count(*) filter (where classification = 'unknown')::int as cl_unknown, count(*) filter (where classification = 'official')::int as cl_official,
            count(*) filter (where classification = 'directory')::int as cl_directory, count(*) filter (where classification = 'marketplace')::int as cl_marketplace,
            count(*) filter (where classification = 'media')::int as cl_media, count(*) filter (where classification = 'irrelevant')::int as cl_irrelevant,
            count(*) filter (where classification = 'parked')::int as cl_parked, count(*) filter (where classification = 'uncertain')::int as cl_uncertain,
            count(*) filter (where classification = 'unknown' and verification_status = 'candidate')::int as queue_probe,
            count(*) filter (where classification in ('official', 'uncertain') and verification_status = 'candidate')::int as queue_verify
       from geo.v_portal_domains where vertical = $1`,
    [slug],
  );
  const n = (k: string) => Number(r[k] ?? 0);
  const dv = (k: string) => Number(d?.[k] ?? 0);
  return {
    listings: Object.fromEntries(["published", "verified", "needs_review", "candidate", "rejected", "removed"].map((k) => [k, n(`listings_${k}`)])),
    domains: Object.fromEntries(["candidate", "verified", "probable", "needs_review", "rejected"].map((k) => [k, dv(k)])),
    classification: Object.fromEntries(["unknown", "official", "directory", "marketplace", "media", "irrelevant", "parked", "uncertain"].map((k) => [k, dv(`cl_${k}`)])),
    queueProbe: dv("queue_probe"), queueVerify: dv("queue_verify"), brands: n("brands"), publishedCities: n("published_cities"),
    googleRated: n("google_rated_brands"), googleAvg: r.google_avg_rating === null || r.google_avg_rating === undefined ? null : Number(r.google_avg_rating),
  };
}
