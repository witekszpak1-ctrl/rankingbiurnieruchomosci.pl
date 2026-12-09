import { notFound, redirect } from "next/navigation";
import { canManage, isOperator, sessionEmail } from "./auth";
import { getSiteEntry, siteBase, type SiteEntry } from "./sites";
import { demoFor } from "./stara-strona";

/**
 * Strona i prefiks adresu dla podstron panelu. Panel strony demo jest otwarty, panel strony klienta tylko dla
 * właściciela i operatora: pozostałych odsyłamy do logowania kodem z maila.
 * Wyjątek (Witek 9.12.2026: "każda strona ma mieć swój dashboard"): niekupiona strona firmy z gotowym demem ma
 * panel do obejrzenia bez logowania (guest). Gość nie widzi danych osobowych (leady, czaty, pliki), a zapisy
 * w API i tak wymagają canManage.
 */
export async function panelCtx(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const entry = await getSiteEntry(slug);
  if (!entry) notFound();
  const base = await siteBase(slug);
  const email = await sessionEmail();
  const manage = canManage(email, entry);
  const guest = !manage && guestPreview(entry);
  if (!manage && !guest) redirect(`/logowanie?dalej=${encodeURIComponent(`${base}/panel`)}`);
  return { entry, site: entry.site, base, panel: `${base}/panel`, email, operator: isOperator(email), guest };
}

/** Panel bez logowania: tylko niekupiona strona firmy, która ma gotowe demo (lib/dema.json). */
export function guestPreview(entry: SiteEntry): boolean {
  const st = entry.stored;
  return !entry.demo && !!st && !st.paidAt && !!st.analysisId && !!demoFor(st.analysisId);
}

/** Dla tras API: strona i informacja, czy zalogowana osoba może nią zarządzać. */
export async function siteAccess(slug: string): Promise<{ entry: SiteEntry; manage: boolean; email: string | null } | null> {
  const entry = await getSiteEntry(slug);
  if (!entry) return null;
  const email = await sessionEmail();
  return { entry, manage: canManage(email, entry), email };
}

/** Strony panelu operatora: tylko dla adresów z STRONY_OPERATORS (lokalnie każdy zalogowany, gdy lista jest pusta). */
export async function requireOperator(): Promise<string> {
  const email = await sessionEmail();
  if (!email || !isOperator(email)) redirect("/logowanie?dalej=%2Fadmin");
  return email;
}
