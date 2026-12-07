import { notFound, redirect } from "next/navigation";
import { canManage, isOperator, sessionEmail } from "./auth";
import { getSiteEntry, siteBase, type SiteEntry } from "./sites";

/**
 * Strona i prefiks adresu dla podstron panelu. Panel strony demo jest otwarty, panel strony klienta tylko dla
 * właściciela i operatora: pozostałych odsyłamy do logowania kodem z maila.
 */
export async function panelCtx(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const entry = await getSiteEntry(slug);
  if (!entry) notFound();
  const base = await siteBase(slug);
  const email = await sessionEmail();
  if (!canManage(email, entry)) redirect(`/logowanie?dalej=${encodeURIComponent(`${base}/panel`)}`);
  return { entry, site: entry.site, base, panel: `${base}/panel`, email, operator: isOperator(email) };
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
