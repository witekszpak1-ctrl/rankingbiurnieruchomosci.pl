/**
 * Realizacje na /realizacje (przebudowa flyilo, 10.12.2026). Tylko prawdziwe prace. Zrzut na danych przykładowych
 * ma etykietę "dane przykładowe", strona pokazowa etykietę "strona pokazowa". Bez nazw klientów, opinii i liczb.
 */
import { REALIZATIONS } from "./landing";

export type WorkGroup = "aplikacje" | "strony-3d" | "strony";
export type Work = {
  key: string;
  group: WorkGroup;
  name: string;
  text: string;
  /** Ścieżka do zrzutu 2560 px; wersja 1280 px ma końcówkę -1280.webp. */
  img: string;
  alt: string;
  badge?: "dane przykładowe" | "strona pokazowa";
  link?: { href: string; label: string; external?: boolean };
};

export const WORK_GROUPS: { key: WorkGroup; label: string }[] = [
  { key: "aplikacje", label: "Aplikacje" },
  { key: "strony-3d", label: "Strony 3D" },
  { key: "strony", label: "Strony" },
];

export const WORKS_HEAD = {
  label: "Realizacje",
  h1: "Zobacz, co już *zbudowaliśmy*",
  lead: "Pokazujemy tylko prawdziwe prace. Zrzuty systemów są na danych przykładowych, a strony pokazowe wyraźnie oznaczamy.",
  all: "Wszystkie",
};

export const WORKS: Work[] = [
  {
    key: "system-sprzedazy",
    group: "aplikacje",
    name: "System sprzedaży",
    text: "Zapytania z reklam i formularzy, zadania, kalendarz, mailing i raporty w jednym miejscu zamiast w kilku programach.",
    img: "/landing/app-crm-leady.webp",
    alt: "System sprzedaży: zapytania klientów na tablicy etapów",
    badge: "dane przykładowe",
    link: { href: "/aplikacje#crm", label: "Zobacz system" },
  },
  {
    key: "generator-ofert",
    group: "aplikacje",
    name: "Generator ofert",
    text: "Klient dostaje link do strony oferty, sam wybiera wariant i akceptuje ją jednym kliknięciem, zamiast czytać PDF.",
    img: "/landing/app-oferta-start.webp",
    alt: "Strona oferty dla klienta: termin, liczba gości i cena",
    badge: "dane przykładowe",
    link: { href: "/aplikacje#oferty", label: "Zobacz generator" },
  },
  ...REALIZATIONS.map(
    (r): Work => ({
      key: r.host,
      group: "strony",
      name: r.name,
      text: r.text,
      img: r.img,
      alt: `Strona ${r.name} (${r.host})`,
      link: { href: r.url, label: r.host, external: true },
    }),
  ),
];
