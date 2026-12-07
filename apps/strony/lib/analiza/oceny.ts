import { siteVerdict } from "./findings";
import type { Report, SiteVerdict } from "./types";

/**
 * Oceny strony w skali 1-5 według kryteriów (prośba Witka 7.12: więcej kryteriów, skala 1-5 zamiast etykiet).
 * 1 = fatalnie, 5 = bardzo dobrze. null = nie dało się ocenić (np. Google nie zmierzył szybkości).
 * Ogólna: średnia ważona dostępnych kryteriów. Najwięcej waży to, co klient widzi od razu: wygląd x3, nowoczesność i treść x2.
 */
export type Criterion = "wyglad" | "nowoczesnosc" | "telefon" | "szybkosc" | "seo" | "tresc" | "kontakt";
export type Scores = Partial<Record<Criterion, number | null>> & {
  ogolna: number | null;
  /** Powody, dla których strona jest do przeróbki (pusta lista = nie jest). */
  redo: string[];
};

/** Próg Witka 7.12: słaby wynik PageSpeed na telefonie sam w sobie oznacza stronę do przeróbki. */
export const MOBILE_REDO_BELOW = 70;

export const CRITERION_LABEL: Record<Criterion, string> = {
  wyglad: "Wygląd",
  nowoczesnosc: "Nowoczesność",
  telefon: "Telefon",
  szybkosc: "Szybkość",
  seo: "SEO",
  tresc: "Treść",
  kontakt: "Kontakt",
};
const WEIGHT: Record<Criterion, number> = { wyglad: 3, nowoczesnosc: 2, tresc: 2, telefon: 1, szybkosc: 1, seo: 1, kontakt: 1 };
export const CRITERIA: Criterion[] = ["wyglad", "nowoczesnosc", "telefon", "szybkosc", "seo", "tresc", "kontakt"];

export type ScoreInput = {
  design?: number | null;
  mobile?: number | null;
  desktop?: number | null;
  seo?: number | null;
  viewport?: boolean | null;
  https?: boolean | null;
  verdict?: SiteVerdict | null;
  words?: number;
  photos?: number;
  template?: string;
  shop?: boolean;
  phones?: number;
  emails?: number;
  forms?: number;
};

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));
/** Wynik Google 0-100 na skalę 1-5. */
export const from100 = (v: number | null | undefined) => (v == null ? null : v >= 90 ? 5 : v >= 70 ? 4 : v >= 50 ? 3 : v >= 30 ? 2 : 1);

export function scoreSite(i: ScoreInput): Scores {
  const s: Scores = { ogolna: null, redo: [] };
  s.wyglad = i.design ?? null;
  // Gotowy szablon albo resztki sklepu = strona przestarzała (Witek 7.12), więc wygląd najwyżej 2.
  if (s.wyglad != null && (i.template || i.shop)) s.wyglad = Math.min(s.wyglad, 2);
  if (i.verdict) {
    // Nowoczesność: punkty za ślady wieku (stara technika, rok w stopce, szablon, resztki sklepu, brak https...).
    const p = i.verdict.points;
    s.nowoczesnosc = p === 0 ? 5 : p === 1 ? 4 : p === 2 ? 3 : p <= 4 ? 2 : 1;
  }
  if (i.viewport === false) s.telefon = 1;
  else if (i.viewport) s.telefon = from100(i.mobile) ?? 4;
  s.szybkosc = i.mobile != null && i.desktop != null ? from100((i.mobile * 2 + i.desktop) / 3) : from100(i.mobile ?? i.desktop);
  s.seo = from100(i.seo);
  if (i.words != null) {
    let t = 5;
    if (i.words < 150) t -= 2;
    else if (i.words < 350) t -= 1;
    if ((i.photos ?? 0) < 3) t -= 1;
    if (i.template) t -= 1;
    if (i.shop) t -= 1;
    s.tresc = clamp(t);
  }
  if (i.phones != null) s.kontakt = clamp(1 + (i.phones > 0 ? 2 : 0) + ((i.emails ?? 0) > 0 ? 1 : 0) + ((i.forms ?? 0) > 0 ? 1 : 0));
  let sum = 0;
  let w = 0;
  for (const c of CRITERIA) {
    const v = s[c];
    if (v == null) continue;
    sum += v * WEIGHT[c];
    w += WEIGHT[c];
  }
  s.ogolna = w ? clamp(sum / w) : null;
  // Słaby wygląd albo przestarzała strona nie może dać dobrej oceny ogólnej, nawet gdy technika jest w porządku.
  const worst = Math.min(s.wyglad ?? 5, s.nowoczesnosc ?? 5);
  if (s.ogolna != null && worst <= 2) s.ogolna = Math.min(s.ogolna, worst);
  if (i.mobile != null && i.mobile < MOBILE_REDO_BELOW) s.redo.push(`słaby wynik Google na telefonie (${i.mobile}/100)`);
  if (i.viewport === false) s.redo.push("nie działa dobrze na telefonie");
  if (s.wyglad != null && s.wyglad <= 2) s.redo.push(`słaby wygląd (${s.wyglad}/5)`);
  if (s.ogolna != null && s.ogolna <= 2) s.redo.push(`niska ocena ogólna (${s.ogolna}/5)`);
  return s;
}

export function scoreReport(r: Omit<Report, "findings">, design?: number | null): Scores {
  const p = r.page;
  return scoreSite({
    design: design ?? r.design?.score ?? null,
    mobile: r.speed.mobile?.performance,
    desktop: r.speed.desktop?.performance,
    seo: r.speed.mobile?.seo ?? r.speed.desktop?.seo,
    viewport: p ? !!p.viewport : null,
    https: p?.https,
    verdict: siteVerdict(r),
    words: p?.words,
    photos: p?.photos?.length,
    template: p?.age?.template,
    shop: p?.age?.shopLeftovers,
    phones: p?.phones.length,
    emails: p?.emails.length,
    forms: p?.forms,
  });
}

export const SCORE_WORD = ["", "fatalnie", "słabo", "średnio", "dobrze", "bardzo dobrze"];
export const SCORE_HEX = ["#667085", "#b42318", "#c4320a", "#b54708", "#3f8f29", "#067647"];
