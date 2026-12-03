/**
 * Przegląd stron firm (tabela site_reviews, migracja 0026): czy strona firmy jest stara, brzydka albo zepsuta, czyli
 * czy warto zaproponować nową. Robot robi screeny i pomiary, Claude Code ocenia, a tu w panelu właściciel wybiera
 * firmy do oferty. Opis: docs/przeglad-stron.md.
 *
 * Panel działa też bez tabeli (kod wdrożony przed migracją): wtedy kolumna i filtry są puste, a sekcja na karcie firmy
 * mówi, że przegląd nie jest włączony.
 */
import { listingScope } from "./admin-scope";
import { query } from "./db";

/** Etapy przeglądu po ludzku. Kolejność jak w obiegu pracy. */
export const SITE_STAGE_LABELS: Record<string, string> = {
  shot: "screeny zrobione, czeka na ocenę",
  failed: "nie udało się otworzyć strony",
  rated: "oceniona",
  selected: "wybrana do nowej strony",
  package: "zbieranie materiałów ze strony",
  built: "nowa strona gotowa",
  offered: "oferta wysłana",
  skipped: "pominięta",
};

/** Filtr „Przegląd strony”: etapy plus firmy jeszcze niesprawdzone. */
export const SITE_STAGE_FILTERS: Record<string, string> = { brak: "jeszcze nie sprawdzona", ...SITE_STAGE_LABELS };

export const SITE_VERDICT_LABELS: Record<string, string> = {
  broken: "nie działa",
  replace: "do wymiany",
  improve: "do poprawy",
  good: "dobra",
};

/** Filtr „Ocena strony”: grupy plus skrót do najsłabszych (do wymiany albo niedziałające). */
export const SITE_VERDICT_FILTERS: Record<string, string> = {
  slabe: "do wymiany albo nie działa",
  ...SITE_VERDICT_LABELS,
};

export const SITE_VERDICT_TONE: Record<string, string> = { broken: "bad", replace: "bad", improve: "warn", good: "ok" };

/** Decyzje właściciela na karcie firmy (etapy ustawiane ręcznie). */
export const SITE_DECISIONS: Record<string, string> = {
  selected: "Wybierz do nowej strony",
  offered: "Oferta wysłana",
  skipped: "Pomiń",
};

export const FIRM_SORTS: Record<string, string> = {
  "": "najnowsze firmy",
  ocena: "najsłabsze strony najpierw",
  przeglad: "ostatnio sprawdzone strony",
};

let tableReady = false;

/** Czy tabela przeglądu już istnieje (migracja 0026). Po pierwszym „tak” nie pytamy bazy ponownie. */
export async function hasSiteReviews(): Promise<boolean> {
  if (tableReady) return true;
  const rows = await query<{ ok: boolean }>(
    "select to_regclass('public.site_reviews') is not null and to_regclass('public.site_review_shots') is not null as ok",
  );
  tableReady = rows[0]?.ok === true;
  return tableReady;
}

/**
 * Najnowszy przegląd dowolnej domeny marki (alias `sr`) do list. Robot sprawdza jedną oficjalną domenę na markę, ale
 * marka mogła zmienić domenę, więc bierzemy ostatnio zmieniony wpis.
 */
export function siteReviewLateral(brandCol: string): string {
  return `left join lateral (
       select s.domain_id, s.stage, s.verdict, s.score, s.updated_at, s.shot_at from site_reviews s
       join domains sd on sd.id = s.domain_id where sd.brand_id = ${brandCol}
       order by s.updated_at desc limit 1
     ) sr on true`;
}

/** Warunek SQL dla filtrów listy firm. Wartości spoza słowników są pomijane (nie trafiają do SQL). */
export function siteReviewWhere(stage: string | undefined, verdict: string | undefined): string {
  const parts: string[] = [];
  if (stage === "brak") parts.push("sr.domain_id is null");
  else if (stage && Object.hasOwn(SITE_STAGE_LABELS, stage)) parts.push(`sr.stage = '${stage}'`);
  if (verdict === "slabe") parts.push("sr.verdict in ('broken', 'replace')");
  else if (verdict && Object.hasOwn(SITE_VERDICT_LABELS, verdict)) parts.push(`sr.verdict = '${verdict}'`);
  return parts.length ? parts.join(" and ") : "true";
}

export type SiteReviewSummary = { stages: Record<string, number>; verdicts: Record<string, number>; total: number };

/** Liczby do paska nad listą firm: ile stron na którym etapie i w której grupie oceny (branża portalu). */
export async function siteReviewSummary(): Promise<SiteReviewSummary | null> {
  if (!(await hasSiteReviews())) return null;
  const rows = await query<{ stage: string; verdict: string | null; n: number }>(
    `select s.stage, s.verdict, count(*)::int as n from site_reviews s
     where exists (select 1 from domains d join listings l on l.brand_id = d.brand_id
                   where d.id = s.domain_id and ${listingScope("l")})
     group by 1, 2`,
  );
  const stages: Record<string, number> = {};
  const verdicts: Record<string, number> = {};
  let total = 0;
  for (const r of rows) {
    stages[r.stage] = (stages[r.stage] ?? 0) + r.n;
    if (r.verdict) verdicts[r.verdict] = (verdicts[r.verdict] ?? 0) + r.n;
    total += r.n;
  }
  return { stages, verdicts, total };
}

export type SiteReview = {
  domainId: string;
  host: string;
  stage: string;
  verdict: string | null;
  score: number | null;
  looksLike: number | null;
  defects: string[];
  strengths: string[];
  summary: string | null;
  pitch: string | null;
  notes: string[];
  url: string | null;
  shotId: string | null;
  error: string | null;
  attempts: number;
  ratedBy: string | null;
  note: string | null;
  shotAt: Date | null;
  ratedAt: Date | null;
  decidedAt: Date | null;
  shots: { kind: string; width: number | null; height: number | null }[];
};

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);

/** Przegląd strony marki dla karty firmy: null, gdy jeszcze nie sprawdzana; "off", gdy brak tabeli. */
export async function getSiteReview(brandId: string): Promise<SiteReview | null | "off"> {
  if (!(await hasSiteReviews())) return "off";
  const rows = await query<Omit<SiteReview, "defects" | "strengths" | "notes" | "shots"> & { defects: unknown; strengths: unknown; metrics: unknown }>(
    `select s.domain_id as "domainId", d.host, s.stage, s.verdict, s.score, s.looks_like as "looksLike", s.defects,
            s.strengths, s.summary, s.pitch, s.metrics, s.url, s.shot_id as "shotId", s.error, s.attempts, s.rated_by as "ratedBy", s.note,
            s.shot_at as "shotAt", s.rated_at as "ratedAt", s.decided_at as "decidedAt"
     from site_reviews s join domains d on d.id = s.domain_id
     where d.brand_id = $1 order by s.updated_at desc limit 1`,
    [brandId],
  );
  const row = rows[0];
  if (!row) return null;
  const shots = await query<SiteReview["shots"][number]>(
    "select kind, width, height from site_review_shots where domain_id = $1 order by kind",
    [row.domainId],
  );
  const metrics = (row.metrics ?? {}) as Record<string, unknown>;
  const { metrics: _metrics, ...rest } = row;
  return {
    ...rest,
    defects: strings(row.defects),
    strengths: strings(row.strengths),
    notes: strings(metrics.notes),
    shots,
  };
}

/** Screen strony z bazy, tylko dla domeny firmy z branży portalu. */
export async function getSiteShot(domainId: string, kind: string): Promise<Buffer | null> {
  if (!(await hasSiteReviews())) return null;
  const rows = await query<{ image: Buffer }>(
    `select s.image from site_review_shots s
     where s.domain_id = $1 and s.kind = $2
       and exists (select 1 from domains d join listings l on l.brand_id = d.brand_id
                   where d.id = s.domain_id and ${listingScope("l")})`,
    [domainId, kind],
  );
  return rows[0]?.image ?? null;
}
