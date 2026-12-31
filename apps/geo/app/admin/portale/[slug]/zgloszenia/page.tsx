import { redirect } from "next/navigation";

import { one, type SP } from "@/components/Notice";
import { requireAdmin } from "@/lib/auth";
import { inboxHref, parseFilter } from "@/lib/zgloszenia";

export const dynamic = "force-dynamic";

/** Dawne klucze zakładek tego ekranu; skrzynka ma własne (lib/zgloszenia.ts). */
const OLD_TABS: Record<string, string> = { zapytania: "klienci", wiadomosci: "firmy" };

/** Zgłoszenia portalu są w jednej skrzynce z kontaktem i treścią (Witek 31.12.2026). Stary adres i zakładka portalu prowadzą tam. */
export default async function PortalSubmissions({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  await requireAdmin(`/admin/portale/${slug}/zgloszenia`);
  const typ = one((await searchParams).typ) ?? "";
  // Wiadomości od firm bez NIP nie mają znanego portalu, więc filtr po portalu by je ukrył: pokazujemy wszystkie.
  redirect(inboxHref(parseFilter({ typ: OLD_TABS[typ] ?? typ, portal: typ === "wiadomosci" ? "" : slug })));
}
