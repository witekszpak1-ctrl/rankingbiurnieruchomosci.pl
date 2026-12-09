import type { CSSProperties } from "react";
import { contrast, ensureContrast, mix } from "./color";
import { paleta } from "./paleta";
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


export function szVars(t: Theme): CSSProperties {
  // Paleta 60/30/10 (lib/paleta.ts, wzory od Witka 9.12): jasne tło, głęboki kolor marki, jeden żywy akcent przeciwny do marki.
  const P = paleta(t.primary, t.accent);
  const cream = P.ivory;
  const cream2 = mix(P.ivory, P.second, 0.05);
  const ink = mix(P.second, "#0b0b0f", 0.55);
  const dark = P.second;
  const darkL = mix(P.second, "#ffffff", 0.12);
  // akcent jako tekst na jasnym tle: gdy za jasny (limonka, mięta) - przyciemniony do czytelności
  const accTxt = ensureContrast(P.acc, cream, 3.2);
  // przycisk na jasnym tle: akcent; gdy akcent za jasny na kremowym tle - kolor marki z białym napisem
  const btnOnLight = contrast(P.acc, cream) >= 2.2;
  const gold = btnOnLight ? P.acc : P.second;
  const onGold = btnOnLight ? P.accInk : "#ffffff";
  const em = accTxt;
  const emD = ensureContrast(P.acc, cream, 4.6);
  const heroAcc = P.acc;
  const nav = t.nav ?? "#ffffff";
  const navDark = contrast(nav, "#ffffff") >= 4.5;
  const g1 = P.acc, g2 = P.acc, g1l = P.acc, g2l = P.acc;
  const ctaA = gold;
  const cta = gold;
  // na ciemnym/kolorowym tle (menu w kolorze logo, nagłówek na zdjęciu, pasek, stopka) zawsze żywy akcent
  const dkA = P.acc, dkInk = P.accInk;
  const vars: Record<string, string> = {
    "--g1": g1,
    "--g2": g2,
    "--g1l": g1l,
    "--g2l": g2l,
    "--grad": `linear-gradient(120deg, ${g1}, ${g2})`,
    "--grad-l": `linear-gradient(120deg, ${g1l}, ${g2l})`,
    "--cta": cta,
    "--cta-1": ctaA,
    "--cta-dk": dkA,
    "--cta-dk-1": dkA,
    "--on-cta-dk": dkInk,
    "--fd": "'Playfair Display Variable', Georgia, serif",
    "--fb": "'Inter Variable', system-ui, sans-serif",
    "--ease": "cubic-bezier(.2,.8,.2,1)",
    "--r": "28px",
    "--red": em,
    "--red-d": emD,
    "--red-soft": mix(P.second, cream, 0.9),
    "--second": P.second,
    "--acc": P.acc,
    "--acc-ink": P.accInk,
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
    "--shr": hexRgb(mix(P.second, "#1a1a22", 0.5)),
    "--dkr": hexRgb(mix(P.second, "#0a0a12", 0.35)),
    "--hero-acc": heroAcc,
    "--navbg": navDark ? nav : "rgb(255 255 255 / .94)",
    "--nav-ink": navDark ? "#ffffff" : ink,
    "--sh1": "0 1px 2px rgb(var(--shr)/.04),0 10px 24px -10px rgb(var(--shr)/.10),0 30px 60px -36px rgb(var(--shr)/.22)",
    "--sh2": "0 2px 4px rgb(var(--shr)/.05),0 18px 36px -14px rgb(var(--shr)/.16),0 44px 80px -40px rgb(var(--shr)/.34)",
    "--sh-in": "inset 0 3px 10px rgb(var(--shr)/.13),inset 0 -1px 0 rgb(255 255 255/.7),0 2px 6px -2px rgb(var(--shr)/.14)",
    "--g-dark": `radial-gradient(60% 90% at 100% 0%, color-mix(in srgb, ${P.acc} 16%, transparent), transparent 70%), linear-gradient(160deg, ${darkL}, ${dark} 55%)`,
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
