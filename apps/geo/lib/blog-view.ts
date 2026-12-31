/** Czyste funkcje zakładki "Pytania na bloga" (/admin/seo/blog). */
import { FLYILO_BRANCHES } from "./flyilo-pytania";
import { TOPIC_SITES } from "./own-sites";
import { RANKING_PORTALS } from "./ranking-view";

// Blog ma dziś tylko ranking biur nieruchomości (apps/web/portals/*.ts, pole blog).
export const PORTALS_WITH_BLOG = new Set(["nieruchomosci"]);

export type BlogFilters = { portal: string; view: "tematy" | "pytania"; page: number; branch: string };

type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseBlogFilters(sp: Raw): BlogFilters {
  const portal = first(sp.portal);
  const page = Number(first(sp.strona));
  const branch = first(sp.branza);
  return {
    portal: Object.hasOwn(RANKING_PORTALS, portal) || Object.hasOwn(TOPIC_SITES, portal) ? portal : "nieruchomosci",
    // Branże ma tylko strona z tematami w pliku (flyilo).
    branch: Object.hasOwn(TOPIC_SITES, portal) && TOPIC_SITES[portal].fromFile && FLYILO_BRANCHES.some((b) => b.slug === branch) ? branch : "",
    view: first(sp.widok) === "pytania" ? "pytania" : "tematy",
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

export function blogHref(f: BlogFilters, over: Partial<BlogFilters> = {}): string {
  const n = { ...f, ...over };
  const q = new URLSearchParams();
  if (n.portal !== "nieruchomosci") q.set("portal", n.portal);
  if (n.view !== "tematy") q.set("widok", n.view);
  if (n.branch) q.set("branza", n.branch);
  if (n.page > 1) q.set("strona", String(n.page));
  const s = q.toString();
  return s ? `/admin/seo/blog?${s}` : "/admin/seo/blog";
}

/** Jak blisko czytelnikowi do wyboru firmy z rankingu. */
export function fitLabel(fit: number): { label: string; tone: "good" | "warn" | "neutral" } {
  if (fit >= 4) return { label: `bardzo przydatny ${fit}/5`, tone: "good" };
  if (fit === 3) return { label: "średnio 3/5", tone: "warn" };
  return { label: `luźny związek ${fit}/5`, tone: "neutral" };
}
