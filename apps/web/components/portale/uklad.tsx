/**
 * Układ podstron portali 2-8: które bloki stoją na stronie miasta, na profilu firmy i w stopce, w jakiej kolejności
 * i w jakich kolumnach. Bloki (treść) są wspólne, układ i wygląd ma każdy portal własny: tu kolejność i kolumny,
 * w app/portale/<portal>.css wygląd. Portal biur nieruchomości z tego pliku nie korzysta.
 */
import { Fragment, type ReactNode } from "react";

import { currentPortal } from "@/lib/portal";

/** Blok (klucz) albo grupa bloków w kolumnie/pasie o danej klasie. */
export type Tree<K extends string> = K | { c: string; n: Tree<K>[] };

type Theme = "rachunkowe" | "oze" | "remonty" | "budowlane" | "warsztaty" | "przeprowadzki" | "weterynarze" | "estetyka";

export const THEME = currentPortal().themeId as Theme;

const row = <K extends string>(c: string, ...n: Tree<K>[]) => ({ c, n });

export type CityPart = "head" | "photo" | "stats" | "top" | "listHead" | "filters" | "results" | "price" | "guide" | "faq" | "other";

const CITY: Record<Theme, Tree<CityPart>[]> = {
  // Dokument z prawą szyną: zestawienie od razu, liczby i podium obok.
  rachunkowe: ["head", row("cv-cols", row("cv-main", "listHead", "filters", "results", "price", "faq"), row("cv-rail", "stats", "top", "guide")), "other"],
  // Panel i zdjęcie, potem firmy; podium i liczby dopiero pod listą.
  oze: [row("cv-open", "head", "photo"), row("cv-list", "listHead", "filters", "results"), row("cv-soft", "top", "stats"), row("cv-pair", "price", "guide"), "faq", "other"],
  // Duże kafle podium przed listą, na końcu mozaika informacji.
  remonty: [row("cv-open", "head", "photo"), "top", row("cv-list", "listHead", "filters", "results"), row("cv-bento", "price", "stats", "guide"), "other", "faq"],
  // Zdjęcie z liczbami na dole, lewa kolumna z filtrami i cenami, czarny pas z podium.
  budowlane: [row("cv-band", "photo", "head", "stats"), row("cv-split", row("cv-rail", "filters", "price"), row("cv-main", "listHead", "results")), row("cv-dark", "top"), row("cv-pair", "guide", "faq"), "other"],
  // Filtry w nagłówku na zdjęciu, lista na całą szerokość, panele pod nią.
  warsztaty: [row("cv-open", row("cv-copy", "head", "filters"), "photo"), row("cv-list", "listHead", "results"), "stats", row("cv-tri", row("cv-stack", "top", "price"), "guide"), "faq", "other"],
  // Wszystko na osi: podium 2-1-3, filtry, lista, zdjęcie z poradą.
  przeprowadzki: ["head", "top", row("cv-list", "listHead", "filters", "results"), row("cv-media", "photo", "guide"), "stats", "price", "faq", "other"],
  // Miękkie karty: liczby pod zdjęciem, porada na kolorowym polu, dwie kolumny na końcu.
  weterynarze: [row("cv-open", "head", row("cv-side", "photo", "stats")), row("cv-list", "listHead", "filters", "results"), row("cv-tint", "guide"), row("cv-pair", "top", "price"), row("cv-pair", "other", "faq")],
  // Zdjęcie po prawej, filtry jak zakładki kategorii, lista w dwóch kolumnach, porada obok liczb.
  estetyka: [row("cv-open", "head", "photo"), row("cv-list", "listHead", "filters", "results"), row("cv-soft", "stats", "guide"), "top", "price", "faq", "other"],
};

export type FirmPart =
  | "about" | "reviews" | "services" | "offers" | "traits" | "prices" | "contact" | "premium" | "scoreDetail" | "similar" | "faq" | "blog" | "owner"
  | "scoreCard" | "lead" | "audit";

const FIRM: Record<Theme, Tree<FirmPart>[]> = {
  // Najpierw ceny i zakres, po prawej wynik i formularz.
  rachunkowe: [row("pf-cols", row("pf-main", "prices", "services", "traits", "about", "premium", "offers", "reviews", "scoreDetail", "similar", "faq", "blog", "owner"), row("pf-rail", "scoreCard", "lead", "contact", "audit"))],
  // Trzy panele pod nagłówkiem, formularz na jasnym polu, wynik na całą szerokość.
  oze: [row("pf-trio", "scoreCard", "reviews", "contact"), row("pf-cols", row("pf-main", "about", "services", "traits", "prices", "premium", "offers"), row("pf-rail", "lead", "audit")), "scoreDetail", row("pf-pair", "faq", "similar"), "blog", "owner"],
  // Pary kart, formularz jako szeroki pas w środku strony.
  remonty: [row("pf-pair", row("pf-col", "about", "services", "traits"), row("pf-col", "scoreCard", "scoreDetail")), row("pf-band", "lead"), row("pf-pair", row("pf-col", "prices", "reviews"), row("pf-col", "contact", "similar")), "premium", "offers", "faq", "blog", "audit", "owner"],
  // Pasek z wynikiem i danymi, zakres robót z formularzem, wynik na czarnym polu.
  budowlane: [row("pf-strip", "scoreCard", "contact"), row("pf-cols", row("pf-main", "services", "prices", "about", "traits", "premium", "offers"), row("pf-rail", "lead", "audit")), row("pf-dark", "scoreDetail"), row("pf-pair", "reviews", "similar"), "faq", "blog", "owner"],
  // Trzy kolumny: dane, treść, formularz.
  warsztaty: [row("pf-three", row("pf-left", "scoreCard", "contact", "similar"), row("pf-main", "services", "prices", "traits", "about", "reviews", "premium", "offers", "scoreDetail", "faq", "blog"), row("pf-rail", "lead", "audit")), "owner"],
  // Jedna kolumna na osi, formularz zaraz pod wynikiem.
  przeprowadzki: [row("pf-one", "scoreCard", "lead", "about", "services", "prices", "traits", "contact", "reviews", "premium", "offers", "scoreDetail", "similar", "faq", "blog", "audit", "owner")],
  // Formularz po lewej, karty po prawej.
  weterynarze: [row("pf-cols", row("pf-rail", "lead", "contact", "audit"), row("pf-main", "scoreCard", "about", row("pf-half", "services", "traits"), "prices", "reviews", "premium", "offers", "faq", "scoreDetail", "similar", "blog")), "owner"],
  // Rozkładówka: tytuł każdej części po lewej, treść po prawej, formularz jako szeroki pas.
  estetyka: [row("pf-duo", "scoreCard", "contact"), row("pf-spread", "about", "services", "prices", "traits", "premium", "offers"), row("pf-band", "lead"), row("pf-spread", "reviews", "scoreDetail", "faq", "similar", "blog", "audit"), "owner"],
};

export type FooterPart = "about" | "cities" | "catalog" | "firms" | "bottom";

const FOOTER: Record<Theme, Tree<FooterPart>[]> = {
  rachunkowe: [row("wrap ft-cols", "about", "cities", "catalog", "firms"), "bottom"],
  oze: [row("wrap ft-split", "about", row("ft-links", "catalog", "firms", "cities")), "bottom"],
  remonty: [row("wrap ft-links", "catalog", "firms", "cities"), row("wrap ft-sign", "about"), "bottom"],
  budowlane: [row("wrap ft-cities", "cities"), row("wrap ft-cols", "about", "catalog", "firms"), "bottom"],
  warsztaty: [row("wrap ft-cols", "catalog", "firms", "cities", "about"), "bottom"],
  przeprowadzki: [row("wrap ft-axis", "about", "catalog", "firms", "cities"), "bottom"],
  weterynarze: [row("wrap ft-card", "about", row("ft-links", "firms", "catalog")), row("wrap ft-cities", "cities"), "bottom"],
  estetyka: [row("wrap ft-mast", "about"), row("wrap ft-links", "cities", "catalog", "firms"), "bottom"],
};

/** Podium na stronie miasta i w rankingu: karty, wąska lista albo duża karta zwycięzcy. */
export const TOP_VARIANT: Record<Theme, "karty" | "lista" | "duza" | "podium"> = {
  rachunkowe: "lista", oze: "lista", remonty: "duza", budowlane: "karty", warsztaty: "lista", przeprowadzki: "podium", weterynarze: "lista", estetyka: "karty",
};

export const cityTree = () => CITY[THEME];
export const firmTree = () => FIRM[THEME];
export const footerTree = () => FOOTER[THEME];

/** Składa bloki według drzewa; puste bloki i grupy bez treści pomija. */
export function arrange<K extends string>(tree: Tree<K>[], parts: Partial<Record<K, ReactNode>>): ReactNode[] {
  return tree.flatMap((t, i) => {
    if (typeof t === "string") return parts[t] ? [<Fragment key={t}>{parts[t]}</Fragment>] : [];
    const inner = arrange(t.n, parts);
    return inner.length > 0 ? [<div key={`${t.c}-${i}`} className={t.c}>{inner}</div>] : [];
  });
}
