import type { CSSProperties } from "react";
import { contrast, ensureContrast, mix } from "./color";
import type { Theme } from "./types";

/**
 * Wygląd stron z generatora = styl dem zaakceptowanych przez Witka (9.12.2026: demo ADMA / Konkret, szklany nagłówek).
 * Stary styl generatora (kwadraty z ikonkami, ciemne pigułki na zdjęciach) usunięty na jego polecenie - nie wracamy do niego.
 * Kolory zawsze z logo klienta: kolor marki na przyciski i wyróżnienia, tło menu = tło logo.
 */

const hexRgb = (hex: string) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};


/** Żywy odcień koloru marki (HSL): nasycenie min. 62%, jasność 40-54%, opcjonalnie przesunięty odcień. */
/** HSL -> #hex (do liczenia kontrastu gradientów). */
function hslHex(h: number, s: number, l: number): string {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
const hslToHex = (css: string) => {
  const m = css.match(/hsl\((\d+) (\d+)% (\d+)%\)/);
  return m ? hslHex(+m[1], +m[2] / 100, +m[3] / 100) : css;
};

function vivid(hex: string, shift = 0, light?: number, minSat = 0.62): string {
  const h0 = hex.replace("#", "");
  const n = parseInt(h0.length === 3 ? h0.replace(/./g, "$&$&") : h0, 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360 + shift) % 360;
  let l = (mx + mn) / 2;
  let sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  sat = d < 0.04 ? sat : Math.max(sat, minSat);
  l = light ?? Math.min(0.54, Math.max(0.4, l));
  return `hsl(${Math.round(h)} ${Math.round(sat * 100)}% ${Math.round(l * 100)}%)`;
}

export function szVars(t: Theme): CSSProperties {
  const cream = mix(t.primary, "#faf9f6", 0.95);
  const cream2 = mix(t.primary, "#f2f0eb", 0.9);
  const ink = contrast(t.ink, cream) >= 7 ? t.ink : "#17181c";
  // ciemne tło stopki i boksu rozmowy: ciemny odcień marki
  const dark = mix(t.primary, "#0d0d10", 0.82);
  const darkL = mix(t.primary, "#0d0d10", 0.68);
  // przycisk główny w kolorze marki; jeśli marka jest bardzo jasna, przyciemniamy, żeby był wyraźny
  const gold = contrast(t.primary, cream) >= 2.2 ? t.primary : ensureContrast(t.primary, cream, 2.6);
  const onGold = contrast(gold, "#ffffff") >= 4.5 ? "#ffffff" : contrast(gold, "#ffffff") >= 3.2 && contrast(gold, ink) < 6 ? "#ffffff" : ink;
  // wyróżnienia: akcent tylko gdy sam jest wyraźny na jasnym tle, inaczej kolor marki (bez przyciemnionych "brudnych" odcieni)
  const em = t.accent !== t.primary && contrast(t.accent, cream) >= 3.2 ? t.accent : ensureContrast(t.primary, cream, 3.2);
  const emD = ensureContrast(t.primary, cream, 4.6);
  // akcent na ciemnym zdjęciu: ten sam kolor co wyróżnienia (marka), rozjaśniony do czytelności
  const heroAcc = ensureContrast(mix(em, "#ffffff", 0.12), "#15151a", 6);
  const nav = t.nav ?? "#ffffff";
  const navDark = contrast(nav, "#ffffff") >= 4.5;
  // gradienty w barwach marki (jak belka flyilo): kolor marki -> sąsiedni odcień
  const g1 = vivid(t.primary, 0), g2 = vivid(t.primary, 32);
  const g1l = vivid(t.primary, 0, 0.66, 0.9), g2l = vivid(t.primary, 32, 0.64, 0.92);
  // Witek 9.12: przycisk MUSI odcinać się od tła, na którym stoi (Zadzwoń w kolorze menu = źle). Dwie wersje:
  // --cta na jasnym tle strony, --cta-dk na ciemnym (menu w kolorze logo, nagłówek na zdjęciu, dolny pasek, stopka).
  const navBgHex = navDark ? nav : "#ffffff";
  const midOf = ([a, b]: [string, string]) => mix(hslToHex(a), hslToHex(b), 0.5);
  const lightOpts: [string, string][] = [
    [g1, g2],
    [vivid(t.accent, 0), vivid(t.accent, 28)],
  ];
  const [ctaA, ctaB] = lightOpts.find((o) => contrast(midOf(o), cream) >= 3) ?? [vivid(t.primary, 0, 0.42, 0.8), vivid(t.primary, 30, 0.42, 0.8)];
  const cta = `linear-gradient(120deg, ${ctaA}, ${ctaB})`;
  const darkBgs = [navDark ? nav : dark, dark];
  const okDark = (o: [string, string]) => darkBgs.every((bg) => contrast(midOf(o), bg) >= 3);
  const darkOpts: [string, string, string][] = [
    [ctaA, ctaB, "#ffffff"],
    [vivid(t.accent, 0), vivid(t.accent, 28), "#ffffff"],
    [vivid(t.primary, 0, 0.72, 0.9), vivid(t.primary, 32, 0.68, 0.92), ink],
    ["hsl(44 96% 62%)", "hsl(30 95% 58%)", "#17181c"],
  ];
  const [dkA, dkB, dkInk] = darkOpts.find((o) => okDark([o[0], o[1]]) && contrast(midOf([o[0], o[1]]), o[2]) >= 3) ?? darkOpts[3];
  const vars: Record<string, string> = {
    "--g1": g1,
    "--g2": g2,
    "--g1l": g1l,
    "--g2l": g2l,
    "--grad": `linear-gradient(120deg, ${g1}, ${g2})`,
    "--grad-l": `linear-gradient(120deg, ${g1l}, ${g2l})`,
    "--cta": cta,
    "--cta-1": ctaA,
    "--cta-dk": `linear-gradient(120deg, ${dkA}, ${dkB})`,
    "--cta-dk-1": dkA,
    "--on-cta-dk": dkInk,
    "--fd": "'Playfair Display Variable', Georgia, serif",
    "--fb": "'Inter Variable', system-ui, sans-serif",
    "--ease": "cubic-bezier(.2,.8,.2,1)",
    "--r": "28px",
    "--red": em,
    "--red-d": emD,
    "--red-soft": mix(t.primary, "#ffffff", 0.88),
    "--gold": gold,
    "--gold-h": mix(gold, "#000000", 0.08),
    "--gold-l": mix(gold, "#ffffff", 0.22),
    "--gold-dd": mix(gold, "#000000", 0.18),
    "--on-gold": onGold,
    "--ink": ink,
    "--ink-2": mix(ink, cream, 0.22),
    "--muted": ensureContrast(mix(ink, cream, 0.45), cream, 4.6),
    "--line": mix(ink, cream, 0.88),
    "--line-2": mix(ink, cream, 0.8),
    "--cream": cream,
    "--cream-2": cream2,
    "--card": "#ffffff",
    "--dark": dark,
    "--dark-l": darkL,
    "--shr": hexRgb(mix(t.primary, "#1a1a22", 0.8)),
    "--dkr": hexRgb(mix(t.primary, "#0d0d10", 0.85)),
    "--hero-acc": heroAcc,
    "--navbg": navDark ? nav : "rgb(255 255 255 / .94)",
    "--nav-ink": navDark ? "#ffffff" : ink,
    "--sh1": "0 1px 2px rgb(var(--shr)/.04),0 10px 24px -10px rgb(var(--shr)/.10),0 30px 60px -36px rgb(var(--shr)/.22)",
    "--sh2": "0 2px 4px rgb(var(--shr)/.05),0 18px 36px -14px rgb(var(--shr)/.16),0 44px 80px -40px rgb(var(--shr)/.34)",
    "--sh-in": "inset 0 3px 10px rgb(var(--shr)/.13),inset 0 -1px 0 rgb(255 255 255/.7),0 2px 6px -2px rgb(var(--shr)/.14)",
    "--g-dark": `radial-gradient(70% 120% at 100% 0%, color-mix(in srgb, ${g2} 55%, transparent), transparent 70%), radial-gradient(60% 110% at 0% 100%, color-mix(in srgb, ${g1} 60%, transparent), transparent 70%), linear-gradient(150deg, ${darkL}, ${dark} 60%, ${mix(dark, "#000000", 0.3)})`,
  };
  return vars as CSSProperties;
}

/** Czy menu jest ciemne (logo na ciemnym tle): wtedy logo bez mieszania kolorów i jasne napisy. */
export const navIsDark = (t: Theme) => contrast(t.nav ?? "#ffffff", "#ffffff") >= 4.5;

/** Zdjęcie wygenerowane przez AI (lib/obrazy-ai.ts) - podpisujemy "zdjęcie poglądowe". */
export const isAiPhoto = (src?: string | null) => Boolean(src && /^\/api\/zdjecia\/[^/]+\/[0-9a-f]{20}\.webp$/.test(src));

/**
 * Tytuł oferty bez śmieci z portali i starej strony: kodu w nawiasie ("[TC541399]"), nazwy firmy na końcu
 * ("- Tekton Property") i powtórzonych spacji. Witek 9.12: surowe tytuły z kodami wyglądały tragicznie.
 */
export function cleanOfferTitle(title: string, company?: string): string {
  let t = title.replace(/\s*[[(][A-Z]{0,4}[-/]?\d{3,}[A-Z0-9/-]*[\])]\s*/g, " ");
  const firm = (company ?? "").split(/[\s,.-]+/).filter((w) => w.length > 2)[0];
  if (firm) t = t.replace(new RegExp(`\\s*[-|–—:]\\s*[^-|–—:]*${firm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^-|–—:]*$`, "i"), "");
  t = t.replace(/\s*[-|–—:]\s*(biuro nieruchomości|nieruchomości|property|real estate)[^-|–—:]*$/i, "");
  t = t.replace(/\s{2,}/g, " ").replace(/[\s,;:-]+$/, "").trim();
  return t || title;
}
