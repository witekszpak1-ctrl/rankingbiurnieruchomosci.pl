/** Czyste funkcje zakładki "Badanie fraz" (/admin/seo). */
import { KEYWORD_SITES } from "./own-sites";
import { RANKING_PORTALS } from "./ranking-view";

export const PAGES = { wszystkie: "wszystkie", brak: "nie mamy strony", mamy: "mamy stronę" } as const;
export type PageFilter = keyof typeof PAGES;
export const KEYWORDS_PER_PAGE = 100;

export type KeywordFilters = { portal: string; show: PageFilter; search: string; page: number };

type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseKeywordFilters(sp: Raw): KeywordFilters {
  const portal = first(sp.portal);
  const show = first(sp.strona_nasza);
  const page = Number(first(sp.strona));
  return {
    portal: Object.hasOwn(RANKING_PORTALS, portal) || Object.hasOwn(KEYWORD_SITES, portal) ? portal : "nieruchomosci",
    show: Object.hasOwn(PAGES, show) ? (show as PageFilter) : "wszystkie",
    search: first(sp.szukaj).trim().slice(0, 80),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

export function keywordsHref(f: KeywordFilters, over: Partial<KeywordFilters> = {}): string {
  const n = { ...f, ...over };
  const q = new URLSearchParams();
  if (n.portal !== "nieruchomosci") q.set("portal", n.portal);
  if (n.show !== "wszystkie") q.set("strona_nasza", n.show);
  if (n.search) q.set("szukaj", n.search);
  if (n.page > 1) q.set("strona", String(n.page));
  const s = q.toString();
  return s ? `/admin/seo?${s}` : "/admin/seo";
}

/** Trudność 0-100 słowami (jak łatwo wejść na pierwszą stronę Google). */
export function difficultyLabel(difficulty: number | null): { label: string; tone: "good" | "warn" | "bad" | "neutral" } {
  if (difficulty === null) return { label: "-", tone: "neutral" };
  if (difficulty < 30) return { label: `łatwa ${difficulty}`, tone: "good" };
  if (difficulty < 60) return { label: `średnia ${difficulty}`, tone: "warn" };
  return { label: `trudna ${difficulty}`, tone: "bad" };
}
