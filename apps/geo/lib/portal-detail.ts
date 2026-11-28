/**
 * Czyste funkcje szczegółów portalu (/admin/portale/<slug>/...): zakładki, filtry z parametrów adresu, składanie zapytań
 * SQL na widokach geo.v_portal_* (db/geo/0007_portal_detail.sql) i etykiety. Bez dostępu do bazy, więc da się je testować.
 * Każde zapytanie ma slug branży jako $1 (parametr, nigdy sklejany tekst), a wartości filtrów idą parametrami.
 */

type Raw = Record<string, string | string[] | undefined>;

export const PORTAL_PAGE_SIZE = 100;

/** Portal nieruchomości ma ruch (tabela page_views nie ma kolumny z portalem) i oferty ze stron biur. */
export const TRAFFIC_PORTAL = "nieruchomosci";
export const OFFERS_PORTALS: readonly string[] = ["nieruchomosci"];

export type PortalTab = { key: string; label: string; path: string };

export function portalTabs(slug: string): PortalTab[] {
  const base = `/admin/portale/${slug}`;
  const tabs: PortalTab[] = [
    { key: "przeglad", label: "Przegląd", path: base },
    { key: "firmy", label: "Firmy", path: `${base}/firmy` },
    { key: "domeny", label: "Domeny", path: `${base}/domeny` },
    { key: "miasta", label: "Miasta", path: `${base}/miasta` },
    { key: "przebiegi", label: "Przebiegi robota", path: `${base}/przebiegi` },
    { key: "zgloszenia", label: "Zgłoszenia", path: `${base}/zgloszenia` },
  ];
  if (OFFERS_PORTALS.includes(slug)) tabs.push({ key: "oferty", label: "Oferty", path: `${base}/oferty` });
  if (slug === TRAFFIC_PORTAL) tabs.push({ key: "ruch", label: "Ruch", path: `${base}/ruch` });
  return tabs;
}

/** Adres panelu portalu (apps/web /admin): `<adres portalu>/admin` plus ścieżka. Brak adresu portalu = brak odnośnika. */
export function portalAdminUrl(portalUrl: string | null | undefined, path = ""): string | null {
  if (!portalUrl) return null;
  const base = portalUrl.replace(/\/+$/, "");
  if (!/^https?:\/\//.test(base)) return null;
  return `${base}/admin${path}`;
}

function str(v: string | string[] | undefined, max = 80): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function page(v: string | string[] | undefined): number {
  const n = Number.parseInt(str(v, 6), 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10_000) : 0;
}

const SLUGLIKE = /^[a-z0-9-]{1,60}$/;

// ===== Firmy =====

export const FIRM_STATUS_LABEL: Record<string, string> = {
  published: "na stronie",
  verified: "potwierdzona, czeka na opis",
  needs_review: "bez potwierdzenia w rejestrze",
  candidate: "nowa, niesprawdzona",
  rejected: "odrzucona",
  removed: "usunięta",
};
export const FIRM_STATUSES = Object.keys(FIRM_STATUS_LABEL);

export type FirmFilters = { status: string; city: string; q: string; page: number };

export function parseFirmFilters(sp: Raw): FirmFilters {
  const status = str(sp.status, 20);
  const city = str(sp.miasto, 60);
  return {
    status: FIRM_STATUSES.includes(status) ? status : "",
    city: SLUGLIKE.test(city) ? city : "",
    q: str(sp.q, 80),
    page: page(sp.strona),
  };
}

/** `%` i `_` w szukanej nazwie są zwykłymi znakami (nie wzorcem). */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export type Built = { sql: string; params: unknown[] };

function firmWhere(slug: string, f: FirmFilters): { where: string; params: unknown[] } {
  const params: unknown[] = [slug];
  const where = ["vertical = $1"];
  if (f.status) { params.push(f.status); where.push(`listing_status = $${params.length}`); }
  if (f.city) { params.push(f.city); where.push(`city_slug = $${params.length}`); }
  if (f.q) { params.push(likePattern(f.q)); where.push(`firm_name ilike $${params.length}`); }
  return { where: where.join(" and "), params };
}

export function buildFirmsCount(slug: string, f: FirmFilters): Built {
  const { where, params } = firmWhere(slug, f);
  return { sql: `select count(*)::int as n from geo.v_portal_firms where ${where}`, params };
}

export function buildFirmsList(slug: string, f: FirmFilters): Built {
  const { where, params } = firmWhere(slug, f);
  params.push(PORTAL_PAGE_SIZE, f.page * PORTAL_PAGE_SIZE);
  return {
    sql: `select * from geo.v_portal_firms where ${where} order by created_at desc, firm_name limit $${params.length - 1} offset $${params.length}`,
    params,
  };
}

// ===== Domeny =====

/** Stany domen jak w panelu katalogu (Znalezione strony) plus kolejka weryfikacji. Warunki są stałe (bez danych z adresu). */
export const DOMAIN_STATES: Record<string, { label: string; where: string }> = {
  czeka: { label: "czeka na sprawdzenie", where: "verification_status = 'candidate' and classification <> 'official'" },
  biuro: { label: "biuro, czeka na rejestry", where: "classification = 'official' and verification_status = 'candidate'" },
  potwierdzona: { label: "firma potwierdzona", where: "verification_status in ('verified', 'probable')" },
  bez_potwierdzenia: { label: "biuro bez potwierdzenia w rejestrze", where: "verification_status = 'needs_review'" },
  do_weryfikacji: { label: "kolejka weryfikacji (do przeglądu i prawdopodobne)", where: "verification_status in ('needs_review', 'probable')" },
  odrzucona: { label: "odrzucona", where: "verification_status = 'rejected'" },
  na_stronie: { label: "dodane na stronę", where: "on_site" },
};

export const CLASSIFICATION_LABEL: Record<string, string> = {
  unknown: "nieznana", official: "strona firmy", directory: "katalog", marketplace: "portal ogłoszeń", media: "media",
  irrelevant: "nietrafiona", parked: "zaparkowana", uncertain: "niepewna",
};

export const VERIFICATION_LABEL: Record<string, string> = {
  candidate: "kandydat", verified: "zweryfikowana", probable: "prawdopodobna", needs_review: "do przeglądu", rejected: "odrzucona",
};

export type DomainFilters = { state: string; city: string; q: string; page: number };

export function parseDomainFilters(sp: Raw): DomainFilters {
  const state = str(sp.stan, 30);
  const city = str(sp.miasto, 80);
  return { state: DOMAIN_STATES[state] ? state : "", city, q: str(sp.q, 80), page: page(sp.strona) };
}

function domainWhere(slug: string, f: DomainFilters): { where: string; params: unknown[] } {
  const params: unknown[] = [slug];
  const where = ["vertical = $1"];
  if (f.state && DOMAIN_STATES[f.state]) where.push(`(${DOMAIN_STATES[f.state].where})`);
  if (f.city) { params.push(f.city); where.push(`lower(city_hint) = lower($${params.length})`); }
  if (f.q) { params.push(likePattern(f.q)); where.push(`(host ilike $${params.length} or firm_name ilike $${params.length})`); }
  return { where: where.join(" and "), params };
}

export function buildDomainsList(slug: string, f: DomainFilters): Built {
  const { where, params } = domainWhere(slug, f);
  params.push(PORTAL_PAGE_SIZE, f.page * PORTAL_PAGE_SIZE);
  return {
    sql: `select * from geo.v_portal_domains where ${where} order by first_seen_at desc, host limit $${params.length - 1} offset $${params.length}`,
    params,
  };
}

export function buildDomainsCount(slug: string, f: DomainFilters): Built {
  const { where, params } = domainWhere(slug, f);
  return { sql: `select count(*)::int as n from geo.v_portal_domains where ${where}`, params };
}

/** Liczby domen na stan (bez filtrów miasta i nazwy), jednym zapytaniem. */
export function buildDomainStateCounts(slug: string): Built {
  const cols = Object.entries(DOMAIN_STATES).map(([k, v]) => `count(*) filter (where ${v.where})::int as "${k}"`).join(", ");
  return { sql: `select ${cols}, count(*)::int as "all" from geo.v_portal_domains where vertical = $1`, params: [slug] };
}

export function domainState(row: { verification_status: string; classification: string }): string {
  if (row.verification_status === "verified" || row.verification_status === "probable") return "potwierdzona";
  if (row.verification_status === "needs_review") return "bez_potwierdzenia";
  if (row.verification_status === "rejected") return "odrzucona";
  if (row.classification === "official") return "biuro";
  return "czeka";
}

// ===== Przebiegi =====

export type RunFilters = { stage: string; status: string; days: number };
export const RUN_DAY_OPTIONS = [1, 7, 30] as const;

export function parseRunFilters(sp: Raw): RunFilters {
  const stage = str(sp.etap, 40);
  const status = str(sp.status, 20);
  const days = Number.parseInt(str(sp.dni, 3), 10);
  return {
    stage: /^[a-z0-9_]{1,40}$/.test(stage) ? stage : "",
    status: ["ok", "failed", "running"].includes(status) ? status : "",
    days: (RUN_DAY_OPTIONS as readonly number[]).includes(days) ? days : 7,
  };
}

/** Przebiegi branży: wiersz z pustą branżą to nieruchomości (jak w robocie). */
export function buildRunsList(slug: string, f: RunFilters, limit = 300): Built {
  const params: unknown[] = [slug, String(f.days)];
  const where = [`coalesce(vertical, 'nieruchomosci') = $1`, `started_at > now() - ($2 || ' days')::interval`];
  if (f.stage) { params.push(f.stage); where.push(`stage = $${params.length}`); }
  if (f.status) { params.push(f.status); where.push(`status = $${params.length}`); }
  params.push(limit);
  return { sql: `select * from geo.v_pipeline_runs where ${where.join(" and ")} order by started_at desc limit $${params.length}`, params };
}

// ===== Zgłoszenia =====

export type StatusFilter = { status: string };

export function parseStatusFilter(sp: Raw, allowed: readonly string[]): StatusFilter {
  const s = str(sp.status, 20);
  return { status: allowed.includes(s) ? s : "" };
}

export const LEAD_STATUSES = ["new", "done"] as const;
export const CLAIM_STATUSES = ["new", "done", "rejected"] as const;
export const REQUEST_STATUSES = ["new", "in_progress", "done", "rejected"] as const;

export const SUBMISSION_STATUS_LABEL: Record<string, string> = { new: "nowe", in_progress: "w toku", done: "załatwione", rejected: "odrzucone" };

export const LEAD_TOPIC_LABEL: Record<string, string> = {
  kupno: "kupno", sprzedaz: "sprzedaż", wynajem: "wynajem", najem: "najem", wycena: "wycena", inne: "inne",
};
export const CLAIM_WANTS_LABEL: Record<string, string> = {
  update: "aktualizacja danych", claim: "przejęcie profilu", remove: "usunięcie wpisu", other: "inna sprawa",
};
export const REQUEST_KIND_LABEL: Record<string, string> = { correction: "korekta danych", removal: "usunięcie wpisu", other: "inna sprawa" };

export type SubmissionKind = "leads" | "claims" | "requests";

const SUBMISSION_VIEW: Record<SubmissionKind, { view: string; id: string; extra: string }> = {
  leads: { view: "geo.v_portal_leads", id: "lead_id", extra: "topic as kind, firm_name, listing_id, city_name" },
  claims: { view: "geo.v_portal_claims", id: "claim_id", extra: "wants as kind, firm_name, listing_id, city_name" },
  requests: { view: "geo.v_portal_requests", id: "request_id", extra: "kind, null::text as firm_name, null::uuid as listing_id, null::text as city_name" },
};

export function buildSubmissionCounts(kind: SubmissionKind, slug: string): Built {
  const v = SUBMISSION_VIEW[kind];
  return {
    sql: `select status, count(*)::int as n, count(*) filter (where created_at > now() - interval '30 days')::int as n30, max(created_at) as last_at
            from ${v.view} where vertical = $1 group by status`,
    params: [slug],
  };
}

export function buildSubmissionList(kind: SubmissionKind, slug: string, status: string, limit = 200): Built {
  const v = SUBMISSION_VIEW[kind];
  const params: unknown[] = [slug];
  let where = "vertical = $1";
  if (status) { params.push(status); where += ` and status = $${params.length}`; }
  params.push(limit);
  return {
    sql: `select ${v.id} as id, ${v.extra}, status, created_at, handled_at from ${v.view} where ${where}
           order by (status = 'new') desc, created_at desc limit $${params.length}`,
    params,
  };
}

// ===== Oferty i miasta =====

export function buildOffersList(slug: string): Built {
  return { sql: `select * from geo.v_portal_offers where vertical = $1 order by active desc, firm_name limit 500`, params: [slug] };
}

export function buildCityProgress(slug: string): Built {
  return {
    sql: `select * from geo.v_portal_city_progress where vertical = $1
           order by search_enabled desc, (deep_requested_at is null), (last_searched_at is not null), search_priority nulls last, city_name`,
    params: [slug],
  };
}

export function buildCityFirms(slug: string, citySlug: string): Built {
  return {
    sql: `select * from geo.v_portal_firms where vertical = $1 and city_slug = $2 order by (listing_status = 'published') desc, firm_name`,
    params: [slug, citySlug],
  };
}

// ===== Przegląd =====

/** Status wpisu na kafel: liczby z geo.v_portal_stats (kolumny listings_*). */
export const LISTING_STATUS_ORDER = ["published", "verified", "needs_review", "candidate", "rejected", "removed"] as const;

export function pageCount(total: number): number {
  return Math.max(1, Math.ceil(total / PORTAL_PAGE_SIZE));
}

/** Adres listy z zachowaniem filtrów i numerem strony (puste filtry pomijamy). */
export function listHref(path: string, params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "" && !(k === "strona" && v === 0)) sp.set(k, String(v));
  const qs = sp.toString();
  return qs ? `${path}?${qs}` : path;
}
