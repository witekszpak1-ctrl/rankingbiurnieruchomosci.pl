/** Widok "Widoczność w AI" (/admin/widocznosc): czyste funkcje na wynikach cyklicznego pomiaru (robot: geo-ranking). */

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
export const WINDOWS = [7, 14, 30] as const;
export const PHRASES_PER_PAGE = 50;

export type OwnLink = { domain: string; position: number | null; url?: string | null };
export type Firm = { name: string; position: number; card?: number | null };

export type AnswerRow = {
  promptId: string;
  text: string;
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

/** Domena z podstroną, żeby było widać, czy AI linkuje ranking miasta, czy profil konkretnej firmy. */
function ownPage(link: OwnLink): string {
  if (!link.url) return link.domain;
  try {
    const path = decodeURIComponent(new URL(link.url).pathname).replace(/\/+$/, "");
    return `${link.domain}${path}`;
  } catch {
    return link.domain;
  }
}

/** "2. Alfa (wizytówka 1)": miejsce firmy w odpowiedzi i numer jej wizytówki, gdy ją ma (ChatGPT). */
export function firmLabel(firm: Firm): string {
  return `${firm.position}. ${firm.name}${firm.card ? ` (wizytówka ${firm.card})` : ""}`;
}

export function ownLabel(link: OwnLink, sources: number): string {
  return link.position === null ? `${link.domain}: w treści, bez linku` : `${ownPage(link)}: link ${link.position}. z ${sources}`;
}

export type Phrase = { promptId: string; text: string; answers: AnswerRow[] };

/** Odpowiedzi pogrupowane po pytaniu, silniki w stałej kolejności. */
export function groupByPhrase(rows: AnswerRow[]): Phrase[] {
  const phrases = new Map<string, Phrase>();
  for (const row of rows) {
    const phrase = phrases.get(row.promptId) ?? { promptId: row.promptId, text: row.text, answers: [] };
    phrase.answers.push(row);
    phrases.set(row.promptId, phrase);
  }
  const order = (p: string) => {
    const i = (ENGINES as readonly string[]).indexOf(p);
    return i < 0 ? ENGINES.length : i;
  };
  for (const phrase of phrases.values()) phrase.answers.sort((a, b) => order(a.platform) - order(b.platform));
  return [...phrases.values()];
}

export function parseFilters(sp: Record<string, string | string[] | undefined>) {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const portal = first(sp.portal);
  const days = Number(first(sp.dni));
  const page = Number(first(sp.strona));
  return {
    portal: portal in RANKING_PORTALS ? portal : "nieruchomosci",
    days: (WINDOWS as readonly number[]).includes(days) ? days : WINDOWS[0],
    search: first(sp.szukaj).trim().slice(0, 80),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}
