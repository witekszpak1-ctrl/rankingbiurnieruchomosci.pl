/**
 * Bramka zgody dla narzędzi (bez zależności serwerowych, używa jej baner cookies w przeglądarce i testy).
 */
import { type Category, TOOLS, type ToolKey } from "./tracking-tools";

/**
 * Strony, na których narzędzia analityczne i reklamowe nie działają wcale: panel administratora i jego logowanie
 * (to ruch właściciela, zawyżał statystyki w Analytics; decyzja właściciela 1.12.2026).
 */
export function isTrackingExcludedPath(pathname: string | null | undefined): boolean {
  return pathname === "/admin" || Boolean(pathname?.startsWith("/admin/"));
}

/**
 * Które narzędzia wolno wczytać przy danej zgodzie: GA4 (statystyki), Meta, TikTok i Google Ads (marketing).
 * Bez zgody na daną kategorię narzędzie nie jest wczytywane. Narzędzie kategorii "any" (GTM) wymaga zgody na którąkolwiek.
 */
export function allowedTools(ids: Partial<Record<ToolKey, string>>, consent: { statistics: boolean; marketing: boolean }): Set<ToolKey> {
  const out = new Set<ToolKey>();
  for (const tool of TOOLS) {
    if (!ids[tool.key]) continue;
    const category: Category | "any" = tool.category;
    const ok = category === "any" ? consent.statistics || consent.marketing : consent[category];
    if (ok) out.add(tool.key);
  }
  return out;
}
