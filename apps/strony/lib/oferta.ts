import { APPS_PRICES } from "./aplikacje";
import { PLANS, RATY, READY_IN } from "./landing";
import { S3D_FROM } from "./strony3d";
import type { Lang } from "./trasy";

/**
 * Kwoty na stronie głównej (przebudowa 12.2026). Żadna kwota nie jest wpisana w komponent: wszystko wynika z cenników
 * w lib/aplikacje.ts (APPS_PRICES) i lib/landing.ts (PLANS, RATY). Strony 3D: od S3D_FROM z lib/strony3d.ts.
 */

/** Aplikacje: płatność w 12 miesięcznych opłatach z dopłatą 20% (instrukcja przebudowy, decyzja 5). */
export const APPS_MONTHS = 12;
export const APPS_MONTHLY_SURCHARGE = 0.2;

const LOCALE: Record<Lang, string> = { pl: "pl-PL", en: "en-GB", de: "de-DE" };

/** Kwota w złotych zapisana według języka strony, bez groszy. */
export function zl(amount: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALE[lang], { style: "currency", currency: "PLN", maximumFractionDigits: 0, useGrouping: "always" }).format(amount);
}

/** Progi cen aplikacji jako liczby (APPS_PRICES trzyma je jako tekst "10 000 zł"). */
export const APPS_AMOUNTS: number[] = APPS_PRICES.map((p) => Number(p.price.replace(/\D/g, "")));

/** Jedna z 12 miesięcznych opłat za aplikację o danej cenie. */
export function appsMonthly(price: number): number {
  return Math.round((price * (1 + APPS_MONTHLY_SURCHARGE)) / APPS_MONTHS);
}

export const OFFER = {
  s3dFrom: S3D_FROM,
  appsFrom: APPS_AMOUNTS[0],
  siteFrom: PLANS[0].price,
  site: PLANS[0],
  sitePro: PLANS[1],
  siteMonths: RATY,
  siteReady: READY_IN,
};

/** Podstawia {klucze} w tekście ze słownika. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}
