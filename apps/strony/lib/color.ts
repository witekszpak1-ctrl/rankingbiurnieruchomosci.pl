import type { CSSProperties } from "react";
import { designVars } from "./styl-strony";
import type { Theme } from "./types";

/**
 * Kolory klienta bywają dowolne (żółte logo, jasnoszary motyw). Tu liczymy wersje, które zawsze mają czytelny kontrast,
 * żeby strona przechodziła audyt dostępności w PageSpeed bez ręcznego poprawiania.
 */

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  return "#" + [r, g, b].map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("");
}

function luminance(rgb: Rgb): number {
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}

export function contrast(a: string, b: string): number {
  const la = luminance(toRgb(a));
  const lb = luminance(toRgb(b));
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export function mix(a: string, b: string, t: number): string {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

/** Biały albo prawie czarny tekst, zależnie od tła. */
export function readableOn(bg: string): string {
  return contrast(bg, "#ffffff") >= 4.5 ? "#ffffff" : "#111827";
}

/** Przyciemnia albo rozjaśnia kolor, aż osiągnie wymagany kontrast z tłem. */
export function ensureContrast(fg: string, bg: string, min = 4.5): string {
  if (contrast(fg, bg) >= min) return fg;
  const target = luminance(toRgb(bg)) > 0.4 ? "#000000" : "#ffffff";
  for (let t = 0.1; t <= 1; t += 0.1) {
    const c = mix(fg, target, t);
    if (contrast(c, bg) >= min) return c;
  }
  return target;
}

const FONTS = {
  marcellus: "var(--ff-marcellus), 'Times New Roman', serif",
  cormorant: "var(--ff-cormorant), 'Times New Roman', serif",
  manrope: "var(--ff-manrope), system-ui, sans-serif",
  intertight: "var(--ff-intertight), 'Inter Variable', system-ui, sans-serif",
  inter: "'Inter Variable', system-ui, sans-serif",
  fraunces: "var(--ff-fraunces), Georgia, serif",
  instrument: "'Instrument Sans Variable', system-ui, sans-serif",
};

/**
 * Zmienne CSS strony klienta. Wspólne kolory marki plus zestaw zależny od stylu (tło, karty, krój pisma, kolor wyróżnień),
 * zawsze z kontrastem sprawdzonym w kodzie, żeby PageSpeed nie zgłaszał problemów z czytelnością.
 */
export function themeVars(t: Theme): CSSProperties {
  const primaryDark = mix(t.primary, "#000000", 0.35);
  const cta = contrast(t.accent, "#ffffff") >= 1.8 ? t.accent : t.primary;
  const base: Record<string, string> = {
    "--c-primary": t.primary,
    "--c-primary-dark": primaryDark,
    "--c-primary-soft": mix(t.primary, "#ffffff", 0.9),
    "--c-on-primary": readableOn(t.primary),
    "--c-primary-text": ensureContrast(t.primary, "#ffffff"),
    "--c-accent": t.accent,
    "--c-on-accent": readableOn(t.accent),
    "--c-accent-on-primary": ensureContrast(t.accent, t.primary),
    "--c-cta": cta,
    "--c-on-cta": readableOn(cta),
    "--c-ink": t.ink,
    "--c-muted": ensureContrast(mix(t.ink, "#ffffff", 0.35), "#ffffff"),
    "--c-surface": mix(t.primary, "#ffffff", 0.95),
    // nagłówek strony: ciemny panel z kolorem marki, kursywa w kolorze akcentu czytelnym na tym tle
    "--hero-from": mix(t.primary, "#000000", 0.15),
    "--hero-to": mix(t.primary, "#000000", 0.55),
    "--hero-em": ensureContrast(t.accent, mix(t.primary, "#000000", 0.35), 3),
    // wyróżnienia na jasnych kartach formularzy (w każdym stylu karta formularza jest jasna)
    "--form-em": ensureContrast(mix(t.accent, t.ink, 0.25), "#ffffff", 3),
    // menu w kolorze tła logo (tryb "ciemny"); wyróżnienia na nim w kolorze marki, czytelne na tym tle
    "--nav": t.nav ?? "#0c0c0c",
    "--nav-em": contrast(t.accent, t.nav ?? "#0c0c0c") >= 3 && t.accent !== t.primary ? t.accent : ensureContrast(t.primary, t.nav ?? "#0c0c0c", 3),
    "--brand-strong": ensureContrast(t.primary, "#ffffff", 4.5),
  };

  let look: Record<string, string>;
  if (t.look === "nowoczesny") {
    const bg = "#ffffff";
    const emTo = ensureContrast(mix(t.primary, t.accent, 0.55), bg, 3);
    look = {
      "--bg": bg,
      "--bg-2": mix(t.primary, "#ffffff", 0.955),
      "--card": "#ffffff",
      "--ink": t.ink,
      "--muted": ensureContrast(mix(t.ink, bg, 0.4), bg),
      "--line": mix(t.ink, bg, 0.9),
      "--em-from": ensureContrast(t.primary, bg, 3),
      "--em-to": emTo,
      "--em": ensureContrast(t.primary, bg, 3),
      "--btn": t.ink,
      "--on-btn": readableOn(t.ink),
      "--eyebrow": ensureContrast(t.primary, bg),
      "--f-display": FONTS.intertight,
      "--f-em": FONTS.intertight,
      "--f-body": FONTS.inter,
      "--hero-ink": t.ink,
      "--hero-muted": ensureContrast(mix(t.ink, "#ffffff", 0.3), mix(t.primary, "#ffffff", 0.85)),
      "--tint-1": mix(t.primary, "#ffffff", 0.72),
      "--tint-2": mix(t.accent, "#ffffff", 0.7),
      "--tint-3": mix(t.primary, "#ffffff", 0.88),
    };
  } else if (t.look === "butikowy") {
    const bg = mix(t.primary, "#0b0a0b", 0.84);
    const ink = "#f6efe9";
    const em = ensureContrast(t.accent, bg, 4.5);
    look = {
      "--bg": bg,
      "--bg-2": mix(t.primary, "#0b0a0b", 0.74),
      "--card": mix(t.primary, "#0b0a0b", 0.78),
      "--ink": ink,
      "--muted": ensureContrast(mix(ink, bg, 0.35), bg),
      "--line": mix(ink, bg, 0.86),
      "--em": em,
      "--btn": em,
      "--on-btn": readableOn(em),
      "--eyebrow": em,
      "--f-display": FONTS.fraunces,
      "--f-em": FONTS.fraunces,
      "--f-body": FONTS.instrument,
      "--hero-ink": ink,
      "--hero-muted": ensureContrast(mix(ink, t.primary, 0.3), mix(t.primary, "#000000", 0.35)),
    };
  } else {
    const bg = mix(t.primary, "#f3ede0", 0.94);
    look = {
      "--bg": bg,
      "--bg-2": mix(t.primary, "#ebe3d2", 0.92),
      "--card": "#ffffff",
      "--ink": t.ink,
      "--muted": ensureContrast(mix(t.ink, bg, 0.42), bg),
      "--line": mix(t.ink, bg, 0.9),
      "--em": ensureContrast(mix(t.accent, t.ink, 0.25), bg, 3),
      "--btn": ensureContrast(t.primary, "#ffffff"),
      "--on-btn": "#ffffff",
      "--eyebrow": ensureContrast(mix(t.accent, t.ink, 0.35), bg),
      "--f-display": FONTS.marcellus,
      "--f-em": FONTS.cormorant,
      "--f-body": FONTS.manrope,
      "--hero-ink": "#ffffff",
      "--hero-muted": "rgba(255,255,255,0.84)",
    };
  }
  return { ...base, ...look, ...designVars(t) } as CSSProperties;
}

/** Kolory i fonty, które musi znać miniatura strony na landingu. */
export function lookFonts(t: Theme): { display: string; body: string } {
  if (t.look === "nowoczesny") return { display: FONTS.intertight, body: FONTS.inter };
  if (t.look === "butikowy") return { display: FONTS.fraunces, body: FONTS.instrument };
  return { display: FONTS.marcellus, body: FONTS.manrope };
}
