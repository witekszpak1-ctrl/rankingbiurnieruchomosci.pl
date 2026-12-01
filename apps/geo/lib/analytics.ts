/**
 * Google Analytics 4 dla publicznych stron aistats.pl (strumień "aistats.pl" w usłudze "Rankingi (wszystkie domeny)",
 * ustawione 1.12.2026 na prośbę właściciela). Identyfikator pomiaru nie jest tajny: i tak trafia do kodu strony.
 * Skrypt wczytuje się dopiero po zgodzie na statystyki w oknie cookies (components/CookieConsent.tsx) i tylko na
 * domenie produkcyjnej, żeby podgląd lokalny nie wysyłał danych. Panel (/admin, /panel) jest poza tym zakresem.
 */
export const GA4_ID = "G-ESJ9R21B99";

export const CONSENT_KEY = "geotrace-zgoda";
export const CONSENT_VERSION = 1;
/** Po roku pytamy ponownie. */
export const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
export const OPEN_CONSENT_EVENT = "geotrace:ustawienia-cookies";

export type StoredConsent = { v: number; statistics: boolean; at: string };

/** Odczyt zapisanej zgody; null = trzeba zapytać (brak, uszkodzona, stara wersja albo starsza niż rok). */
export function parseConsent(raw: string | null, now: number): StoredConsent | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredConsent>;
    if (value.v !== CONSENT_VERSION || typeof value.statistics !== "boolean" || typeof value.at !== "string") return null;
    const at = Date.parse(value.at);
    if (!Number.isFinite(at) || now - at > CONSENT_MAX_AGE_MS || at - now > 60_000) return null;
    return { v: value.v, statistics: value.statistics, at: value.at };
  } catch {
    return null;
  }
}

export function serializeConsent(statistics: boolean, now: number): string {
  return JSON.stringify({ v: CONSENT_VERSION, statistics, at: new Date(now).toISOString() } satisfies StoredConsent);
}

/** Analytics tylko na produkcji (aistats.pl i www), nigdy na localhost ani adresach testowych. */
export function isProductionHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "aistats.pl" || host === "www.aistats.pl";
}
