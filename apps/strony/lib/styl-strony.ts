import { contrast, ensureContrast, mix } from "./color";
import type { Design, Look, Theme } from "./types";

/**
 * Każda strona biura ma wyglądać inaczej (decyzja Witka 7.12.2026). Wygląd to zestaw niezależnych cech:
 * para fontów, kształt (zaokrąglenia), cienie, tło, układ nagłówka, nagłówki sekcji, kolejność sekcji i wariant usług.
 * Kolory i zdjęcia zawsze bierzemy od klienta. Cechy dobiera charakter biura (premium, rodzinne, nowoczesne, inwestycje),
 * jasność koloru marki i stałe losowanie z domeny, a w jednym mieście nie powtarzamy tego samego zestawu.
 */

export const CHARACTERS = ["premium", "rodzinne", "nowoczesne", "inwestycje"] as const;
export type Character = (typeof CHARACTERS)[number];

export const FONT_PAIRS = {
  fraunces: { display: "'Fraunces Variable', Georgia, serif", em: "'Fraunces Variable', Georgia, serif", body: "'Instrument Sans Variable', system-ui, sans-serif", weight: 500, emItalic: true },
  playfair: { display: "'Playfair Display Variable', Georgia, serif", em: "'Playfair Display Variable', Georgia, serif", body: "'DM Sans Variable', system-ui, sans-serif", weight: 600, emItalic: true },
  marcellus: { display: "'Marcellus', 'Times New Roman', serif", em: "'Cormorant Garamond', 'Times New Roman', serif", body: "'Manrope Variable', system-ui, sans-serif", weight: 400, emItalic: true },
  dmserif: { display: "'DM Serif Display', Georgia, serif", em: "'DM Serif Display', Georgia, serif", body: "'DM Sans Variable', system-ui, sans-serif", weight: 400, emItalic: true },
  bricolage: { display: "'Bricolage Grotesque Variable', system-ui, sans-serif", em: "'Bricolage Grotesque Variable', system-ui, sans-serif", body: "'Manrope Variable', system-ui, sans-serif", weight: 700, emItalic: false },
  sora: { display: "'Sora Variable', system-ui, sans-serif", em: "'Sora Variable', system-ui, sans-serif", body: "'Inter Variable', system-ui, sans-serif", weight: 600, emItalic: false },
  grotesk: { display: "'Space Grotesk Variable', system-ui, sans-serif", em: "'Space Grotesk Variable', system-ui, sans-serif", body: "'DM Sans Variable', system-ui, sans-serif", weight: 600, emItalic: false },
  intertight: { display: "'Inter Tight Variable', system-ui, sans-serif", em: "'Inter Tight Variable', system-ui, sans-serif", body: "'Inter Variable', system-ui, sans-serif", weight: 700, emItalic: false },
} as const;
export type FontKey = keyof typeof FONT_PAIRS;

const BY_CHARACTER: Record<Character, { fonts: FontKey[]; shapes: Design["shape"][]; shadows: Design["shadow"][]; heroes: Design["hero"][]; surfaces: Design["surface"][] }> = {
  premium: { fonts: ["fraunces", "playfair", "marcellus", "dmserif"], shapes: ["ostry", "miekki"], shadows: ["linia", "warstwy"], heroes: ["foto", "redakcja", "split"], surfaces: ["kremowy", "ciemny", "bialy"] },
  rodzinne: { fonts: ["bricolage", "dmserif", "sora", "fraunces"], shapes: ["okragly", "miekki"], shadows: ["warstwy", "gleboki"], heroes: ["split", "foto", "centered"], surfaces: ["kremowy", "barwiony", "bialy"] },
  nowoczesne: { fonts: ["grotesk", "sora", "intertight", "bricolage"], shapes: ["miekki", "okragly", "ostry"], shadows: ["gleboki", "linia", "warstwy"], heroes: ["redakcja", "split", "centered"], surfaces: ["bialy", "barwiony"] },
  inwestycje: { fonts: ["intertight", "grotesk", "playfair", "marcellus"], shapes: ["ostry", "miekki"], shadows: ["linia", "warstwy"], heroes: ["redakcja", "foto", "split"], surfaces: ["bialy", "ciemny", "kremowy"] },
};

/** Stałe ziarno z tekstu (FNV-1a), żeby ta sama firma dostawała ten sam wygląd przy ponownym generowaniu. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** Podpis zestawu: po nim sprawdzamy, czy w mieście nie ma już strony z tym samym wyglądem. */
export function designSignature(d: Design): string {
  return [d.fonts, d.hero, d.surface, d.shape].join("/");
}

export function pickDesign(opts: { character: Character; primary: string; seed: string; hasPhoto: boolean; taken?: Set<string> }): Design {
  const set = BY_CHARACTER[opts.character] ?? BY_CHARACTER.nowoczesne;
  // ciemne tło tylko przy ciemnym kolorze marki (jasne logo na ciemnym tle wygląda tanio)
  const darkBrand = contrast(opts.primary, "#ffffff") >= 7;
  const surfaces = set.surfaces.filter((s) => s !== "ciemny" || darkBrand);
  const heroes = set.heroes.filter((h) => h !== "foto" || opts.hasPhoto);
  let best: Design | null = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const r = rng(hash(`${opts.seed}#${attempt}`));
    const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
    const d: Design = {
      fonts: pick(set.fonts),
      shape: pick(set.shapes),
      shadow: pick(set.shadows),
      surface: pick(surfaces.length ? surfaces : ["bialy"]),
      hero: pick(heroes.length ? heroes : ["split"]),
      heads: r() < (opts.character === "premium" || opts.character === "inwestycje" ? 0.5 : 0.2) ? "wersaliki" : "zwykle",
      order: Math.floor(r() * 3) as Design["order"],
      services: r() < 0.5 ? "cards" : "list",
    };
    best ??= d;
    if (!opts.taken?.has(designSignature(d))) return d;
  }
  return best!;
}

/** Stary styl (look) dla miejsc, które jeszcze go czytają: miniatury, panel. */
export function lookFor(d: Design): Look {
  if (d.surface === "ciemny") return "butikowy";
  if (d.surface === "kremowy") return "elegancki";
  return "nowoczesny";
}

/** Zmienne CSS cech wyglądu, nakładane na zestaw ze stylu (themeVars). */
export function designVars(t: Theme): Record<string, string> {
  const d = t.design;
  if (!d) return {};
  const f = FONT_PAIRS[d.fonts] ?? FONT_PAIRS.intertight;
  const radius = d.shape === "ostry" ? ["4px", "6px", "8px", "6px"] : d.shape === "okragly" ? ["22px", "30px", "40px", "999px"] : ["12px", "16px", "22px", "12px"];
  const tint = mix(t.primary, "#000000", 0.5);
  const shadows =
    d.shadow === "linia"
      ? { card: `0 0 0 1px ${mix(t.ink, "#ffffff", 0.86)}`, lift: `0 0 0 1px ${mix(t.ink, "#ffffff", 0.7)}, 0 12px 24px -18px rgb(0 0 0 / 0.25)`, form: `0 0 0 1px ${mix(t.ink, "#ffffff", 0.8)}, 0 24px 48px -30px rgb(0 0 0 / 0.35)` }
      : d.shadow === "gleboki"
        ? {
            card: `0 2px 4px rgb(0 0 0 / 0.04), 0 24px 48px -24px color-mix(in srgb, ${tint} 45%, transparent)`,
            lift: `0 4px 10px rgb(0 0 0 / 0.06), 0 40px 80px -36px color-mix(in srgb, ${tint} 60%, transparent)`,
            form: `0 60px 110px -50px color-mix(in srgb, ${tint} 70%, transparent), 0 2px 8px rgb(0 0 0 / 0.08)`,
          }
        : {
            // warstwy: miękkie, wielowarstwowe cienie z cienką obwódką w kolorze marki
            card: `0 0 0 1px color-mix(in srgb, ${t.primary} 14%, transparent), 0 1px 1px rgb(0 0 0 / 0.04), 0 3px 6px rgb(0 0 0 / 0.04), 0 14px 28px -14px rgb(0 0 0 / 0.16)`,
            lift: `0 0 0 1px color-mix(in srgb, ${t.primary} 20%, transparent), 0 3px 6px rgb(0 0 0 / 0.05), 0 34px 64px -34px rgb(0 0 0 / 0.26)`,
            form: `0 0 0 1px color-mix(in srgb, ${t.primary} 16%, transparent), 0 14px 28px -14px rgb(0 0 0 / 0.18), 0 50px 90px -40px rgb(0 0 0 / 0.3)`,
          };
  const vars: Record<string, string> = {
    "--f-display": f.display,
    "--f-em": f.em,
    "--f-body": f.body,
    "--h-weight": String(f.weight),
    "--em-style": f.emItalic ? "italic" : "normal",
    "--d-r-sm": radius[0],
    "--d-r-md": radius[1],
    "--d-r-lg": radius[1],
    "--d-r-xl": radius[2],
    "--d-r-btn": radius[3],
    "--d-sh-card": shadows.card,
    "--d-sh-lift": shadows.lift,
    "--d-sh-form": shadows.form,
  };
  // kolor wyróżnień w nagłówku bez panelu (redakcja): akcent marki czytelny na tle strony
  const pageBg = d.surface === "barwiony" ? mix(t.primary, "#ffffff", 0.93) : d.surface === "ciemny" ? mix(t.primary, "#0b0a0b", 0.84) : d.surface === "kremowy" ? mix(t.primary, "#f3ede0", 0.94) : "#ffffff";
  vars["--em-page"] = ensureContrast(t.accent, pageBg, 3);
  if (d.surface === "barwiony") {
    vars["--bg"] = mix(t.primary, "#ffffff", 0.93);
    vars["--bg-2"] = mix(t.accent, "#ffffff", 0.9);
    vars["--muted"] = ensureContrast(mix(t.ink, vars["--bg-2"], 0.4), vars["--bg-2"]);
  } else if (d.surface === "bialy") {
    vars["--bg"] = "#ffffff";
    vars["--bg-2"] = mix(t.primary, "#ffffff", 0.96);
  }
  return vars;
}
