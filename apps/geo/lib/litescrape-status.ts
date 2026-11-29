/**
 * Stan salda LiteScrape: ile zostało, ile idzie na dobę i na ile starczy. Czysta funkcja (bez bazy), żeby dało się ją
 * testować. Próbki zapisuje robot w geo.provider_balance (darmowe /api/keys/status).
 */
import { LITESCRAPE_USD_PER_1000 } from "./master";

/** Progi ostrzeżenia, te same co w robocie (katalog_worker/balance.py). */
export const LOW_CALLS = 20_000;
export const LOW_DAYS = 3;
const STALE_HOURS = 6;

export type BalanceSample = { remaining: number; status: string | null; checkedAt: Date };
export type Level = "ok" | "warn" | "bad" | "unknown";
export type LiteScrapeStatus = { remaining: number | null; usd: number | null; perDay: number; daysLeft: number | null; checkedAt: Date | null; level: Level; message: string };

const hours = (a: Date, b: Date) => (a.getTime() - b.getTime()) / 3_600_000;
const fmt = (n: number) => Math.round(n).toLocaleString("pl-PL");

/** `samples` od najnowszej; `calls7d` to zapytania z przebiegów z 7 dni (gdy za mało próbek do tempa). */
export function liteScrapeStatus(samples: BalanceSample[], calls7d: number, now: Date = new Date()): LiteScrapeStatus {
  const latest = samples[0];
  if (!latest) return { remaining: null, usd: null, perDay: 0, daysLeft: null, checkedAt: null, level: "unknown", message: "Robot nie zapisał jeszcze salda." };
  const old = [...samples].reverse().find((s) => hours(latest.checkedAt, s.checkedAt) >= 6);
  // Spadek salda między próbkami; po doładowaniu różnica jest ujemna, wtedy liczymy z przebiegów.
  const perDay = old && old.remaining >= latest.remaining ? ((old.remaining - latest.remaining) / hours(latest.checkedAt, old.checkedAt)) * 24 : calls7d / 7;
  const daysLeft = perDay > 0 ? latest.remaining / perDay : null;
  const base = { remaining: latest.remaining, usd: (latest.remaining / 1000) * LITESCRAPE_USD_PER_1000, perDay, daysLeft, checkedAt: latest.checkedAt };
  if (latest.remaining <= 0 || (latest.status && latest.status !== "active")) {
    return { ...base, level: "bad", message: "LiteScrape nie przyjmuje zapytań (brak salda albo klucz wyłączony). Doładuj konto." };
  }
  if (hours(now, latest.checkedAt) > STALE_HOURS) return { ...base, level: "unknown", message: `Saldo sprzed ponad ${STALE_HOURS} godzin: sprawdź, czy robot działa.` };
  if (latest.remaining < LOW_CALLS || (daysLeft !== null && daysLeft < LOW_DAYS)) {
    const left = daysLeft === null ? "" : ` Przy obecnym tempie starczy na ok. ${daysLeft < 1 ? "mniej niż dzień" : `${Math.floor(daysLeft)} dni`}.`;
    return { ...base, level: "warn", message: `Kończy się saldo LiteScrape: zostało ${fmt(latest.remaining)} zapytań.${left} Doładuj konto.` };
  }
  return { ...base, level: "ok", message: `Saldo LiteScrape: ${fmt(latest.remaining)} zapytań.` };
}
