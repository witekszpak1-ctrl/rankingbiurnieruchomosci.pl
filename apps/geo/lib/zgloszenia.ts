/**
 * Skrzynka zgłoszeń ze wszystkich portali (/admin/zgloszenia, decyzja Witka 31.12.2026: wszystko ma trafiać do aistats.pl).
 * Tu czyste funkcje: rodzaje, filtry z adresu i treść e-maila. Zapytania: zgloszenia-repo.ts, wysyłka: zgloszenia-mail.ts.
 */
import { CLAIM_WANTS_LABEL, LEAD_TOPIC_LABEL, REQUEST_KIND_LABEL } from "./portal-detail";

export const SOURCES = ["claims", "requests", "leads"] as const;
export type Source = (typeof SOURCES)[number];

export const isSource = (v: string): v is Source => (SOURCES as readonly string[]).includes(v);

export const SOURCE_LABEL: Record<Source, string> = {
  claims: "Zgłoszenie właściciela",
  requests: "Wiadomość od firmy",
  leads: "Zapytanie klienta",
};

/** Nazwy zakładek; klucz to wartość `typ` w adresie. */
export const TABS: { key: string; source: Source | null; label: string }[] = [
  { key: "", source: null, label: "Wszystkie" },
  { key: "wlasciciele", source: "claims", label: "Właściciele" },
  { key: "firmy", source: "requests", label: "Wiadomości od firm" },
  { key: "klienci", source: "leads", label: "Zapytania klientów" },
];

/** Statusy, na które wolno zmienić dany rodzaj (te same ograniczenia ma baza). */
export const TARGET_STATUSES: Record<Source, readonly string[]> = {
  claims: ["new", "done", "rejected"],
  requests: ["new", "done", "rejected"],
  leads: ["new", "done"],
};

const KIND: Record<Source, Record<string, string>> = { claims: CLAIM_WANTS_LABEL, requests: REQUEST_KIND_LABEL, leads: LEAD_TOPIC_LABEL };

export const kindLabel = (source: Source, kind: string) => KIND[source][kind] ?? kind;

/** Czy NIP z formularza zgadza się z NIP-em firmy z rejestru. Pusty tekst, gdy nie ma czego porównać. */
export function nipCheck(given: string | null, registry: string | null): { text: string; tone: "good" | "bad" } | null {
  if (!given || !registry) return null;
  return given === registry ? { text: "zgodny z rejestrem", tone: "good" } : { text: `inny niż w rejestrze (${registry})`, tone: "bad" };
}

export type Filter = { tab: string; source: Source | null; open: boolean; portal: string };

type Raw = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/** Wartość `portal` dla zgłoszeń, o których nie wiadomo, skąd przyszły (stare wiadomości bez NIP). */
export const UNKNOWN_PORTAL = "nieznany";

export function parseFilter(sp: Raw): Filter {
  const tab = TABS.find((t) => t.key === str(sp.typ)) ?? TABS[0];
  const portal = str(sp.portal);
  return { tab: tab.key, source: tab.source, open: str(sp.stan) !== "zalatwione", portal: /^[a-z0-9-]{2,40}$/.test(portal) ? portal : "" };
}

/** Adres skrzynki z filtrami; `patch` zmienia wybrane, puste wartości znikają z adresu. */
export function inboxHref(f: Pick<Filter, "tab" | "open" | "portal">, patch: Partial<Pick<Filter, "tab" | "open" | "portal">> = {}): string {
  const v = { ...f, ...patch };
  const q = new URLSearchParams();
  if (v.tab) q.set("typ", v.tab);
  if (!v.open) q.set("stan", "zalatwione");
  if (v.portal) q.set("portal", v.portal);
  const s = q.toString();
  return `/admin/zgloszenia${s ? `?${s}` : ""}`;
}

/** Odmiana: 1 nowe zgłoszenie, 2 nowe zgłoszenia, 5 nowych zgłoszeń. */
export function newCountText(n: number): string {
  const d = n % 10;
  const h = n % 100;
  if (n === 1) return "1 nowe zgłoszenie";
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? `${n} nowe zgłoszenia` : `${n} nowych zgłoszeń`;
}

export type MailItem = { source: Source; kind: string; portalName: string | null; firmName: string | null; cityName: string | null };

/** E-mail o nowych zgłoszeniach. Celowo bez imion, adresów, telefonów i treści: te są tylko w panelu po zalogowaniu. */
export function mailContent(items: MailItem[], siteUrl: string): { subject: string; text: string } {
  const portals = [...new Set(items.map((i) => i.portalName).filter(Boolean))];
  const where = portals.length === 1 ? `: ${portals[0]}` : portals.length ? ` z ${portals.length} portali` : "";
  const lines = items.map((i) => {
    const firm = i.firmName ? `, ${i.firmName}${i.cityName ? ` (${i.cityName})` : ""}` : "";
    return `- ${i.portalName ?? "portal nieznany"}: ${SOURCE_LABEL[i.source].toLowerCase()}, ${kindLabel(i.source, i.kind)}${firm}`;
  });
  return {
    subject: `${newCountText(items.length)}${where}`,
    text: `${lines.join("\n")}\n\nKontakt i treść przeczytasz tutaj:\n${siteUrl}/admin/zgloszenia\n`,
  };
}
