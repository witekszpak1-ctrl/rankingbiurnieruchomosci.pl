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
  /** Ścieżka do zrzutu 2560 px; wersja 1280 px ma końcówkę -1280.webp. Gdy jest tylko jeden plik: single. */
  img: string;
  single?: { width: number; height: number };
  alt: string;
  badge?: "dane przykładowe" | "strona pokazowa";
  link?: { href: string; label: string; external?: boolean };
};

export const WORK_GROUPS: WorkGroup[] = ["aplikacje", "strony-3d", "strony"];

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
  {
    key: "lodziarnia",
    group: "strony-3d",
    name: "Lodziarnia",
    text: "Cztery smaki lodów zmieniają się razem z przewijaniem strony, a niżej jest zwykła strona z jednym przyciskiem.",
    img: "/landing/s3d/demo-lody-1280.webp",
    single: { width: 1280, height: 720 },
    alt: "Strona pokazowa lodziarni: kubełek lodów na jednolitym tle",
    badge: "strona pokazowa",
    link: { href: "/strony-3d", label: "Zobacz strony 3D" },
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
