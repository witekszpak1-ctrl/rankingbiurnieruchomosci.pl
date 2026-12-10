/**
 * Teksty nowej wersji /aplikacje (przebudowa flyilo, 10.12.2026). Stare teksty zostają w lib/aplikacje.ts,
 * tu jest tylko to, co nowe albo zmienione. Kwoty liczą się z APPS_PRICES, żadnej nie wpisujemy ręcznie.
 * Hasło "kod na własność" nie występuje w nowych sekcjach (odpowiedź w pytaniach zostaje bez zmian).
 */
import { APPS_HERO, APPS_PRICES, APPS_STEPS, APPS_VS } from "./aplikacje";

/** Kwota z tekstu ceny ("10 000 zł" -> 10000). */
export function priceAmount(price: string): number {
  return Number(price.replace(/[^\d]/g, ""));
}

/** Kwota jak w cenniku: "1 000 zł" (toLocaleString po polsku nie rozdziela czterech cyfr). */
const zl = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, " ")} zł`;

/** Płatność w miesięcznych opłatach: liczba opłat i dopłata do ceny jednorazowej. Dłuższego okresu nie ma. */
export const APPS_INSTALLMENTS = { months: 12, surcharge: 0.2 };

/** Jedna miesięczna opłata dla ceny jednorazowej (10 000 zł -> 1 000 zł). */
export function monthlyAmount(amount: number): number {
  return Math.round((amount * (1 + APPS_INSTALLMENTS.surcharge)) / APPS_INSTALLMENTS.months);
}

const AMOUNTS = APPS_PRICES.map((p) => priceAmount(p.price));
const MIN = Math.min(...AMOUNTS);
const MAX = Math.max(...AMOUNTS);

export const APPS_PRICE_CARDS = APPS_PRICES.map((p) => ({ ...p, amount: priceAmount(p.price), monthly: zl(monthlyAmount(priceAmount(p.price))) }));

export const APPS_HERO_NEW = {
  label: "Aplikacje na zamówienie",
  h1: "Najpierw gotowa aplikacja. Potem *decyzja o zakupie.*",
  sub: APPS_HERO.h1Sub,
  lead: APPS_HERO.lead,
  cta: "Opisz, czego potrzebujesz",
  cta2: "Zobacz przykłady",
  checks: ["Bez przedpłat i zadatków", "Bez umów na start", "Płacisz, gdy aplikacja Ci pasuje"],
  card: { amount: zl(0), title: "Do zapłaty dziś", text: "Płacisz, gdy aplikacja Ci pasuje" },
  shot: { src: "/landing/app-crm-leady-dark.webp", alt: "System sprzedaży: zapytania klientów na tablicy etapów, dane przykładowe", host: "crm.twojafirma.pl" },
};

/** Czarny pasek liczb pod pierwszym ekranem. */
export const APPS_STATS = [
  { value: zl(0), label: "przedpłat i zadatków" },
  { value: "0", label: "umów na start" },
  { value: `${MIN / 1000}-${MAX / 1000} tys. zł`, label: "cena podana przed startem" },
];

/** Krótka odpowiedź zwykłym tekstem pod pierwszym ekranem (dla wyszukiwarek i asystentów AI). */
export const APPS_ANSWER = `flyilo buduje aplikacje dla małych i średnich firm: systemy do obsługi klientów i sprzedaży, generatory ofert, portale klienta i asystentów firmowych. Aplikacja kosztuje ${APPS_PRICES.map((p) => p.price.replace(" zł", "")).join(", ").replace(/, ([^,]+)$/, " albo $1")} zł, a dokładną cenę znasz, zanim zaczniemy pracę. Nie bierzemy przedpłat: płacisz dopiero wtedy, gdy gotowa aplikacja Ci pasuje.`;

/** Kroki bez "kodu na własność" (krok 4 zmieniony, reszta jak w APPS_STEPS). */
export const APPS_STEPS_NEW = APPS_STEPS.map((s, i) => (i === 3 ? { ...s, text: "Płacisz dopiero za gotową aplikację. Jeśli Ci nie odpowiada, nic nie płacisz." } : s));

/** Porównanie "Tak było" i "U nas" bez punktu o kodzie. */
export const APPS_VS_NEW = { ...APPS_VS, after: { ...APPS_VS.after, points: APPS_VS.after.points.filter((p) => !/kod/i.test(p)) } };

export const APPS_PRICING_NEW = {
  eyebrow: "Cennik",
  title: "Płacisz za gotową aplikację, *nie za obietnice*",
  text: "Dokładną cenę podajemy po rozmowie, zanim zaczniemy pracę.",
  /** Nazwa tej formy płatności ("raty" czy inna) czeka na decyzję Witka, dlatego opis bez nazwy. */
  installments: `Możesz też zapłacić w ${APPS_INSTALLMENTS.months} miesięcznych opłatach: ${APPS_PRICE_CARDS.map((p) => `${APPS_INSTALLMENTS.months} x ${p.monthly}`).join(", ").replace(/, ([^,]+)$/, " albo $1")}.`,
  above: `Powyżej ${zl(MAX)} wycena indywidualna.`,
  note: "Bez przedpłat, zadatków i umów na start. Jeśli gotowa aplikacja Ci nie pasuje, nic nie płacisz.",
};

export const APPS_FOOT_NEW = "Aplikacje dla firm składane z gotowych, sprawdzonych modułów. Płacisz dopiero, gdy aplikacja Ci pasuje.";

export const APPS_META_NEW = {
  title: "Aplikacje dla firm na zamówienie - płacisz, gdy Ci pasuje",
  description: `Systemy do obsługi klientów i sprzedaży, generatory ofert, portale klienta i asystenci firmowi za ${MIN / 1000}, ${AMOUNTS[1] / 1000} albo ${MAX / 1000} tys. zł. Najpierw tworzymy, płacisz dopiero, gdy aplikacja Ci pasuje. Bez przedpłat i zadatków.`,
};
