import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readableOn, themeVars } from "@/lib/color";
import { getSite, getSiteEntry } from "@/lib/sites";
import "../../site.css";

type Props = { params: Promise<{ slug: string }> };

/** Ikona karty przeglądarki dla strony klienta: jego inicjały w kolorze marki (nie nasze logo). */
function siteIcon(text: string, bg: string): string {
  const esc = (s: string) => s.replace(/[&<>"']/g, "");
  const t = esc(text.slice(0, 3).toUpperCase()) || "•";
  const size = t.length > 2 ? 15 : t.length > 1 ? 19 : 24;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="${esc(bg)}"/><text x="24" y="24" dy=".35em" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="${size}" fill="${esc(readableOn(bg))}">${t}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getSiteEntry(slug);
  if (!entry) return {};
  const { site } = entry;
  const t = entry.stored?.tracking;
  // Weryfikacja Google Search Console i Bing Webmaster z panelu klienta (zakładka Integracje i piksele).
  const verification: Metadata["verification"] = t?.gsc || t?.bing ? { google: t.gsc || undefined, other: t.bing ? { "msvalidate.01": t.bing } : undefined } : undefined;
  return {
    title: site.seo.title,
    description: site.seo.description,
    robots: site.status === "podglad" ? { index: false, follow: false } : undefined,
    verification,
    icons: { icon: siteIcon(site.company.logoText, site.theme.primary) },
  };
}

/** Kolory klienta jako zmienne CSS. Wygląd stron = styl dem (components/site/SiteFrame, app/szablon.css); stare warianty data-look/data-design usunięte 9.12.2026. */
export default async function SiteLayout({ children, params }: Props & { children: React.ReactNode }) {
  const { slug } = await params;
  const site = await getSite(slug);
  if (!site) notFound();
  return (
    <div className="site" style={themeVars(site.theme)}>
      {children}
    </div>
  );
}
