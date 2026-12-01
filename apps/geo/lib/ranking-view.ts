/** Widok "Widoczność w AI" (/admin/widocznosc): czyste funkcje na wynikach pomiaru (robot: geo-ranking). */

export const RANKING_PORTALS: Record<string, string> = {
  nieruchomosci: "Biura nieruchomości",
  rachunkowe: "Biura rachunkowe",
  oze: "Firmy OZE",
  remonty: "Firmy remontowe",
  budowlane: "Firmy budowlane",
  warsztaty: "Warsztaty samochodowe",
  przeprowadzki: "Firmy przeprowadzkowe",
  weterynarze: "Weterynarze",
};

export const ENGINES = ["chatgpt", "claude", "gemini", "google_ai_mode", "google_ai_overview", "bing_ai_mode"] as const;
export const ENGINE_SHORT: Record<string, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
  google_ai_mode: "Google AI Mode",
  google_ai_overview: "Google AI Overview",
  bing_ai_mode: "Bing AI",
};

export const WINDOWS = [7, 14, 30] as const;
export const KINDS = { ogolna: "ogólne", wojewodztwo: "województwo", miasto: "miasto" } as const;
export type Kind = keyof typeof KINDS;

export const SHOWS = {
  nasze: "nasza strona albo nasze firmy",
  strona: "tylko nasza strona",
  firmy: "tylko nasze firmy",
  wszystkie: "wszystkie odpowiedzi",
} as const;
export type Show = keyof typeof SHOWS;

export const PHRASES_PER_PAGE = 30;
export const ALL_PORTALS = "wszystkie";

export type Filters = { portal: string; engine: string; days: number; kind: Kind | ""; show: Show; search: string; page: number };

type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseFilters(sp: Raw): Filters {
  const portal = first(sp.portal);
  const engine = first(sp.silnik);
  const days = Number(first(sp.dni));
  const kind = first(sp.rodzaj);
  const show = first(sp.pokaz);
  const page = Number(first(sp.strona));
  return {
    portal: portal === ALL_PORTALS || Object.hasOwn(RANKING_PORTALS, portal) ? portal : "nieruchomosci",
    engine: (ENGINES as readonly string[]).includes(engine) ? engine : "",
    days: (WINDOWS as readonly number[]).includes(days) ? days : WINDOWS[0],
    kind: Object.hasOwn(KINDS, kind) ? (kind as Kind) : "",
    show: Object.hasOwn(SHOWS, show) ? (show as Show) : "nasze",
    search: first(sp.szukaj).trim().slice(0, 80),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Adres widoku z filtrami; wartości domyślne pomija. */
export function filtersHref(f: Filters, over: Partial<Filters> = {}): string {
  const n = { ...f, ...over };
  const q = new URLSearchParams();
  if (n.portal !== "nieruchomosci") q.set("portal", n.portal);
  if (n.engine) q.set("silnik", n.engine);
  if (n.days !== WINDOWS[0]) q.set("dni", String(n.days));
  if (n.kind) q.set("rodzaj", n.kind);
  if (n.show !== "nasze") q.set("pokaz", n.show);
  if (n.search) q.set("szukaj", n.search);
  if (n.page > 1) q.set("strona", String(n.page));
  const s = q.toString();
  return s ? `/admin/widocznosc?${s}` : "/admin/widocznosc";
}

export type OwnLink = { domain: string; position: number | null; url?: string | null };
export type Firm = { name: string; position: number; card?: number | null; verified?: boolean };

export type AnswerRow = {
  promptId: string;
  text: string;
  industry: string;
  kind: Kind;
  platform: string;
  measurementId: string;
  status: string;
  error: string | null;
  sources: number;
  own: OwnLink[];
  firms: Firm[];
};

/**
 * Nasze strony w jednej odpowiedzi: najwcześniejszy link każdej domeny i domeny napisane w treści bez linku
 * (position = null).
 */
export function mergeOwn(links: OwnLink[], inText: string[]): OwnLink[] {
  const best = new Map<string, OwnLink>();
  for (const link of links) {
    const current = best.get(link.domain);
    if (!current || current.position === null || (link.position !== null && link.position < current.position)) best.set(link.domain, link);
  }
  for (const domain of inText) if (!best.has(domain)) best.set(domain, { domain, position: null });
  return [...best.values()].sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9) || a.domain.localeCompare(b.domain));
}

const FIRM_NOISE = new Set(["biuro", "nieruchomości", "nieruchomosci", "agencja", "obrotu"]);

/** Klucz firmy do łączenia powtórzeń: "MERKURY Biuro Nieruchomości" i "Merkury Nieruchomości" to jedna pozycja. */
export function firmKey(name: string): string {
  const lower = name.toLocaleLowerCase("pl");
  return lower.split(/[^\p{L}\p{N}]+/u).filter((w) => w && !FIRM_NOISE.has(w)).join(" ") || lower;
}

/** Jedna pozycja na firmę: zostaje najwcześniejsze miejsce w odpowiedzi, potwierdzenie stroną z dowolnej. */
export function mergeFirms(firms: Firm[]): Firm[] {
  const best = new Map<string, Firm>();
  for (const firm of [...firms].sort((a, b) => a.position - b.position)) {
    const key = firmKey(firm.name);
    const seen = best.get(key);
    if (!seen) best.set(key, { ...firm });
    else if (firm.verified) seen.verified = true;
  }
  return [...best.values()];
}

/** Domena z podstroną, żeby było widać, czy AI linkuje ranking miasta, czy profil konkretnej firmy. */
export function ownPage(link: OwnLink): string {
  if (!link.url) return link.domain;
  try {
    const path = decodeURIComponent(new URL(link.url).pathname).replace(/\/+$/, "");
    return `${link.domain}${path}`;
  } catch {
    return link.domain;
  }
}

/** Krótki opis trafienia: "link 2 z 10" albo "w treści, bez linku". */
export function ownPlace(link: OwnLink, sources: number): string {
  return link.position === null ? "w treści, bez linku" : `link ${link.position} z ${sources}`;
}

export type Phrase = { promptId: string; text: string; industry: string; kind: Kind; answers: AnswerRow[] };

const engineOrder = (p: string) => {
  const i = (ENGINES as readonly string[]).indexOf(p);
  return i < 0 ? ENGINES.length : i;
};

/** Odpowiedzi pogrupowane po pytaniu (kolejność pytań jak w wejściu), silniki w stałej kolejności. */
export function groupByPhrase(rows: AnswerRow[]): Phrase[] {
  const phrases = new Map<string, Phrase>();
  for (const row of rows) {
    const phrase = phrases.get(row.promptId) ?? { promptId: row.promptId, text: row.text, industry: row.industry, kind: row.kind, answers: [] };
    phrase.answers.push(row);
    phrases.set(row.promptId, phrase);
  }
  for (const phrase of phrases.values()) phrase.answers.sort((a, b) => engineOrder(a.platform) - engineOrder(b.platform));
  return [...phrases.values()];
}

/** Czy ta odpowiedź ma coś naszego według wybranego widoku. */
export function isHit(a: Pick<AnswerRow, "status" | "own" | "firms">, show: Show): boolean {
  if (a.status !== "done") return false;
  if (show === "strona") return a.own.length > 0;
  if (show === "firmy") return a.firms.length > 0;
  if (show === "nasze") return a.own.length > 0 || a.firms.length > 0;
  return true;
}

export type GeneralRow = { industry: string; text: string; cells: Record<string, AnswerRow> };

/** Tabela "frazy ogólne x silniki": wiersz dla każdej włączonej frazy, także jeszcze niezmierzonej. */
export function generalMatrix(phrases: { industry: string; template: string }[], answers: AnswerRow[]): GeneralRow[] {
  const rows = new Map<string, GeneralRow>();
  for (const p of phrases) rows.set(`${p.industry}|${p.template}`, { industry: p.industry, text: p.template, cells: {} });
  for (const a of answers) {
    const row = rows.get(`${a.industry}|${a.text}`);
    if (row) row.cells[a.platform] = a;
  }
  return [...rows.values()];
}

// ===== Frazy w panelu =====

export const EVERY_DAYS = [1, 7, 14, 30] as const;
export const EVERY_LABEL: Record<number, string> = { 1: "codziennie", 7: "co tydzień", 14: "co 2 tygodnie", 30: "co 30 dni" };
/** Szacunkowy koszt jednego pytania na wszystkich silnikach: ChatGPT 0,0012 + Claude 0,0115 + 4 x LiteScrape 0,00015. */
export const PHRASE_USD = 0.0012 + 0.0115 + 4 * 0.00015;

export function everyLabel(days: number): string {
  return EVERY_LABEL[days] ?? `co ${days} dni`;
}

/** Ile pytań (na jeden silnik) robi jedna fraza w jednym przebiegu. */
export function phraseTargets(kind: Kind, cities: number): number {
  return kind === "ogolna" ? 1 : kind === "wojewodztwo" ? 16 : cities;
}

export function monthlyUsd(kind: Kind, everyDays: number, cities: number): number {
  return (phraseTargets(kind, cities) * PHRASE_USD * 30) / Math.max(1, everyDays);
}

export type PhraseInput = { industry: string; kind: Kind; template: string; everyDays: number };

export function validatePhrase(input: { industry: string; kind: string; template: string; everyDays: string }): { ok: true; value: PhraseInput } | { ok: false; error: string } {
  const { industry, kind } = input;
  if (!Object.hasOwn(RANKING_PORTALS, industry)) return { ok: false, error: "Nieznany portal." };
  if (!Object.hasOwn(KINDS, kind)) return { ok: false, error: "Wybierz rodzaj frazy." };
  const template = input.template.replace(/\{wojewodztwo\}/g, "{województwo}").replace(/\s+/g, " ").trim();
  if (template.length < 3 || template.length > 200) return { ok: false, error: "Fraza ma mieć od 3 do 200 znaków." };
  const everyDays = Number(input.everyDays);
  if (!(EVERY_DAYS as readonly number[]).includes(everyDays)) return { ok: false, error: "Wybierz, jak często pytać." };
  const marker = kind === "miasto" ? "{miasto}" : kind === "wojewodztwo" ? "{województwo}" : null;
  const braces: string[] = template.match(/\{[^{}]*\}/g) ?? [];
  const stray = /[{}]/.test(template.replace(/\{[^{}]*\}/g, ""));
  if (marker) {
    if (braces.length !== 1 || braces[0] !== marker || stray) return { ok: false, error: `Fraza tego rodzaju musi zawierać dokładnie jedno ${marker}.` };
  } else if (braces.length || stray) {
    return { ok: false, error: "Fraza ogólna nie może zawierać nawiasów {}." };
  }
  return { ok: true, value: { industry, kind: kind as Kind, template, everyDays } };
}
