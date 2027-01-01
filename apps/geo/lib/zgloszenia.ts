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

/** Skąd przyszło: formularz na portalu. */
export const FORM_LABEL: Record<Source, string> = {
  claims: "formularz właściciela na profilu firmy",
  requests: "formularz na stronie „Dla firm”",
  leads: "zapytanie do firmy z jej profilu",
};

/** Pierwsza linia wiadomości ze strony „Dla firm” mówi, z którego profilu ją wysłano (dopisuje ją sam portal: apps/web/lib/requests.ts, PROFILE_PREFIX). */
const FIRM_PREFIX = "Dotyczy profilu: ";
export function splitMessage(source: Source, message: string | null): { about: string | null; text: string | null } {
  if (source !== "requests" || !message?.startsWith(FIRM_PREFIX)) return { about: null, text: message };
  const [first, ...rest] = message.split("\n");
  return { about: first.slice(FIRM_PREFIX.length).trim() || null, text: rest.join("\n").trim() || null };
}

/** Gdy ktoś wszedł na „Dla firm” z menu, a nie z profilu firmy. */
export const NO_PROFILE = "wysłane z formularza ogólnego, nie z profilu";

/** Adres profilu, tylko gdy prowadzi na portal, z którego przyszło zgłoszenie. */
export function profileUrl(portalUrl: string | null, path: string | null, about: string | null): string | null {
  if (!portalUrl?.startsWith("https://")) return null;
  const base = portalUrl.replace(/\/$/, "");
  if (path) return base + path;
  return about?.startsWith(`${base}/`) && !/\s/.test(about) ? about : null;
}

/** Nazwy zakładek; klucz to wartość `typ` w adresie. */
export const TABS: { key: string; source: Source | null; label: string; /** Krótko, nad wąską listą. */ short: string }[] = [
  { key: "", source: null, label: "Wszystkie", short: "Wszystkie" },
  { key: "wlasciciele", source: "claims", label: "Właściciele", short: "Właściciele" },
  { key: "firmy", source: "requests", label: "Wiadomości od firm", short: "Firmy" },
  { key: "klienci", source: "leads", label: "Zapytania klientów", short: "Klienci" },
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

export type Filter = { tab: string; source: Source | null; open: boolean; portal: string; /** Szukany tekst. */ q: string };

type Raw = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/** Wartość `portal` dla zgłoszeń, o których nie wiadomo, skąd przyszły (stare wiadomości bez NIP). */
export const UNKNOWN_PORTAL = "nieznany";

export function parseFilter(sp: Raw): Filter {
  const tab = TABS.find((t) => t.key === str(sp.typ)) ?? TABS[0];
  const portal = str(sp.portal);
  return { tab: tab.key, source: tab.source, open: str(sp.stan) !== "zalatwione", portal: /^[a-z0-9-]{2,40}$/.test(portal) ? portal : "", q: str(sp.q).trim().slice(0, 80) };
}

/** Adres skrzynki z filtrami; `patch` zmienia wybrane, puste wartości znikają z adresu. */
type HrefFilter = Pick<Filter, "tab" | "open" | "portal"> & { q?: string; /** Otwarte zgłoszenie (itemKey). */ id?: string; /** Otwarte tylko obok listy, na telefonie zostaje lista. */ obok?: string };
export function inboxHref(f: HrefFilter, patch: Partial<HrefFilter> = {}): string {
  const v = { ...f, ...patch };
  const q = new URLSearchParams();
  if (v.tab) q.set("typ", v.tab);
  if (!v.open) q.set("stan", "zalatwione");
  if (v.portal) q.set("portal", v.portal);
  if (v.q) q.set("q", v.q);
  if (v.id) q.set("id", v.id);
  if (v.obok) q.set("obok", v.obok);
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

export type MailItem = { source: Source; kind: string; portalName: string | null; firmName: string | null; cityName: string | null; portalUrl: string | null; firmPath: string | null; message: string | null };

/**
 * E-mail o nowych zgłoszeniach: portal, formularz i profil (Witek 1.01.2027). Celowo bez imion, adresów, telefonów i treści:
 * te są tylko w panelu po zalogowaniu. Dlatego nazwę firmy wpisaną ręcznie pomijamy, gdy wygląda na e-mail albo telefon.
 */
export function mailContent(items: MailItem[]): { subject: string; lines: string[] } {
  const portals = [...new Set(items.map((i) => i.portalName).filter(Boolean))];
  const where = portals.length === 1 ? `: ${portals[0]}` : portals.length ? ` z ${portals.length} portali` : "";
  const lines = items.map((i) => {
    const { about } = splitMessage(i.source, i.message);
    const url = profileUrl(i.portalUrl, i.firmPath, about);
    const typed = about && about !== url ? (/@|\d(?:[ -]?\d){6}/.test(about) ? "podany w treści zgłoszenia" : about) : null;
    const name = i.firmName ? `${i.firmName}${i.cityName ? ` (${i.cityName})` : ""}` : typed;
    const profile = [name, url].filter(Boolean).join(", ") || NO_PROFILE;
    return `${i.portalName ?? "portal nieznany"}: ${kindLabel(i.source, i.kind)}. Profil: ${profile}. Skąd: ${FORM_LABEL[i.source]}.`;
  });
  return {
    subject: `${newCountText(items.length)}${where}`,
    lines,
  };
}
