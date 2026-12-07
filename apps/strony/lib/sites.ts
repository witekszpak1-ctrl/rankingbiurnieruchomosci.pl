import { headers } from "next/headers";
import { DEMO_BIURO } from "./demo/biuro";
import { DEMO_ZIELONY } from "./demo/biuro2";
import { DEMO_ATELIER } from "./demo/biuro3";
import { getStoredSite, type StoredSite } from "./store";
import type { Site } from "./types";

/**
 * Strony demo (przykłady na landingu) są w kodzie, strony klientów zapisuje generator w danych serwisu (lib/store).
 * Panel strony demo jest otwarty dla każdego, panel strony klienta wymaga logowania (lib/auth).
 */
const DEMOS: Record<string, Site> = Object.fromEntries([DEMO_BIURO, DEMO_ZIELONY, DEMO_ATELIER].map((s) => [s.slug, s]));

export function getDemoSite(slug: string): Site | null {
  return Object.prototype.hasOwnProperty.call(DEMOS, slug) ? DEMOS[slug] : null;
}

export function listDemoSites(): Site[] {
  return Object.values(DEMOS);
}

export function isDemo(slug: string): boolean {
  return getDemoSite(slug) !== null;
}

export type SiteEntry = { site: Site; demo: boolean; stored: StoredSite | null };

/** Strona po adresie: najpierw demo, potem strony klientów. */
export async function getSiteEntry(slug: string): Promise<SiteEntry | null> {
  const demo = getDemoSite(slug);
  if (demo) return { site: demo, demo: true, stored: null };
  const stored = await getStoredSite(slug);
  return stored ? { site: stored.site, demo: false, stored } : null;
}

export async function getSite(slug: string): Promise<Site | null> {
  return (await getSiteEntry(slug))?.site ?? null;
}

/**
 * Początek adresu strony klienta. Na subdomenie (demo.nasza-domena.pl) middleware ustawia pusty prefiks,
 * a przy podglądzie lokalnym strona żyje pod /s/<slug>.
 */
export async function siteBase(slug: string): Promise<string> {
  const h = await headers();
  const fromProxy = h.get("x-strony-base");
  return fromProxy === "" ? "" : `/s/${slug}`;
}

export function telHref(phone: string): string {
  return "tel:" + phone.replace(/[^\d+]/g, "");
}

export function waHref(whatsapp: string, text: string): string {
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
}
