/**
 * Paleta stron biur (Witek 9.12.2026: "ładne kolory, nie bure", "wszędzie kontrast").
 * Zamiast mieszać kolor z logo z czernią (wychodziły brązy), dopasowujemy markę do najbliższej czystej rodziny barw
 * (skale Tailwind, strojone w OKLCH) i bierzemy z niej gotowe odcienie. Gradient = rodzina marki + sąsiednia żywa rodzina.
 */
export type Fam = { n: string; hue: number; c50: string; c100: string; c300: string; c400: string; c500: string; c600: string; c700: string; c900: string; next: string };

const F: Fam[] = [
  { n: "red", hue: 0, c50: "#fef2f2", c100: "#fee2e2", c300: "#fca5a5", c400: "#f87171", c500: "#ef4444", c600: "#dc2626", c700: "#b91c1c", c900: "#7f1d1d", next: "rose" },
  { n: "orange", hue: 25, c50: "#fff7ed", c100: "#ffedd5", c300: "#fdba74", c400: "#fb923c", c500: "#f97316", c600: "#ea580c", c700: "#c2410c", c900: "#7c2d12", next: "amber" },
  { n: "amber", hue: 38, c50: "#fffbeb", c100: "#fef3c7", c300: "#fcd34d", c400: "#fbbf24", c500: "#f59e0b", c600: "#d97706", c700: "#b45309", c900: "#78350f", next: "orange" },
  { n: "lime", hue: 84, c50: "#f7fee7", c100: "#ecfccb", c300: "#bef264", c400: "#a3e635", c500: "#84cc16", c600: "#65a30d", c700: "#4d7c0f", c900: "#365314", next: "green" },
  { n: "green", hue: 142, c50: "#f0fdf4", c100: "#dcfce7", c300: "#86efac", c400: "#4ade80", c500: "#22c55e", c600: "#16a34a", c700: "#15803d", c900: "#14532d", next: "emerald" },
  { n: "emerald", hue: 160, c50: "#ecfdf5", c100: "#d1fae5", c300: "#6ee7b7", c400: "#34d399", c500: "#10b981", c600: "#059669", c700: "#047857", c900: "#064e3b", next: "teal" },
  { n: "teal", hue: 173, c50: "#f0fdfa", c100: "#ccfbf1", c300: "#5eead4", c400: "#2dd4bf", c500: "#14b8a6", c600: "#0d9488", c700: "#0f766e", c900: "#134e4a", next: "cyan" },
  { n: "cyan", hue: 189, c50: "#ecfeff", c100: "#cffafe", c300: "#67e8f9", c400: "#22d3ee", c500: "#06b6d4", c600: "#0891b2", c700: "#0e7490", c900: "#164e63", next: "sky" },
  { n: "sky", hue: 199, c50: "#f0f9ff", c100: "#e0f2fe", c300: "#7dd3fc", c400: "#38bdf8", c500: "#0ea5e9", c600: "#0284c7", c700: "#0369a1", c900: "#0c4a6e", next: "blue" },
  { n: "blue", hue: 217, c50: "#eff6ff", c100: "#dbeafe", c300: "#93c5fd", c400: "#60a5fa", c500: "#3b82f6", c600: "#2563eb", c700: "#1d4ed8", c900: "#1e3a8a", next: "indigo" },
  { n: "indigo", hue: 239, c50: "#eef2ff", c100: "#e0e7ff", c300: "#a5b4fc", c400: "#818cf8", c500: "#6366f1", c600: "#4f46e5", c700: "#4338ca", c900: "#312e81", next: "violet" },
  { n: "violet", hue: 258, c50: "#f5f3ff", c100: "#ede9fe", c300: "#c4b5fd", c400: "#a78bfa", c500: "#8b5cf6", c600: "#7c3aed", c700: "#6d28d9", c900: "#4c1d95", next: "fuchsia" },
  { n: "fuchsia", hue: 292, c50: "#fdf4ff", c100: "#fae8ff", c300: "#f0abfc", c400: "#e879f9", c500: "#d946ef", c600: "#c026d3", c700: "#a21caf", c900: "#701a75", next: "pink" },
  { n: "pink", hue: 330, c50: "#fdf2f8", c100: "#fce7f3", c300: "#f9a8d4", c400: "#f472b6", c500: "#ec4899", c600: "#db2777", c700: "#be185d", c900: "#831843", next: "rose" },
  { n: "rose", hue: 350, c50: "#fff1f2", c100: "#ffe4e6", c300: "#fda4af", c400: "#fb7185", c500: "#f43f5e", c600: "#e11d48", c700: "#be123c", c900: "#881337", next: "pink" },
];
const byName = (n: string) => F.find((f) => f.n === n)!;

function hsl(hex: string): { h: number; s: number; l: number } {
  const x = hex.replace("#", "");
  const n = parseInt(x.length === 3 ? x.replace(/./g, "$&$&") : x, 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l };
}

/** Rodzina barw dla koloru marki; szare/czarne marki biorą akcent, a gdy i on jest szary - niebieski. */
export function brandFamily(primary: string, accent?: string): { fam: Fam; pair: Fam } {
  const pick = [primary, accent].find((c) => c && hsl(c).s >= 0.18 && hsl(c).l > 0.06 && hsl(c).l < 0.94);
  let fam = byName("blue");
  if (pick) {
    const h = hsl(pick).h;
    // brązy (pomarańcz bardzo ciemny) traktujemy jak czerwień/pomarańcz żywą, nie jak bursztyn
    fam = F.reduce((a, f) => {
      const da = Math.min(Math.abs(a.hue - h), 360 - Math.abs(a.hue - h));
      const df = Math.min(Math.abs(f.hue - h), 360 - Math.abs(f.hue - h));
      return df < da ? f : a;
    });
  }
  return { fam, pair: byName(fam.next) };
}

/**
 * Zasada 60/30/10 (wzory od Witka 9.12.2026: Navy Heather + Spearmint, Mallard Green + Pomodoro Red, Petrol + Ember,
 * Midnight Grape + Kiwi...): 60% jasne ciepłe tło, 30% głęboki kolor marki (nagłówki, ciemne sekcje, menu),
 * 10% jeden żywy akcent PRZECIWNY do marki (przyciski, wyróżnione słowo, ikony, paski). Akcent zawsze kontrastuje z marką:
 * czerwone menu -> zielony przycisk, granat -> pomarańcz, zieleń -> czerwień, fiolet -> limonka.
 */
export type Paleta = { ivory: string; second: string; acc: string; accInk: string };

const ACC: Record<string, [string, string]> = {
  // rodzina marki -> [akcent, kolor napisu na akcencie]
  red: ["#12C97F", "#06281a"], rose: ["#12C97F", "#06281a"], pink: ["#1FE6A0", "#06281a"],
  orange: ["#1F7BFF", "#ffffff"], amber: ["#1F7BFF", "#ffffff"], lime: ["#7C3AED", "#ffffff"],
  green: ["#F03E28", "#ffffff"], emerald: ["#F03E28", "#ffffff"], teal: ["#FF5B1A", "#ffffff"],
  cyan: ["#FF5B1A", "#ffffff"], sky: ["#FF5F00", "#ffffff"], blue: ["#FF5F00", "#ffffff"],
  indigo: ["#1FE6A0", "#06281a"], violet: ["#CCFF1A", "#1c1530"], fuchsia: ["#CCFF1A", "#1c1530"],
};

/** Głęboki kolor marki (30%): ciemny odcień rodziny, nie brąz i nie szarość. */
const SECOND: Record<string, string> = {
  red: "#7a1620", rose: "#6e1430", pink: "#5e1640", orange: "#7a2e0e", amber: "#6b3a0a", lime: "#2f4a12",
  green: "#16403d", emerald: "#0f4034", teal: "#134e4a", cyan: "#164e63", sky: "#0c3d63", blue: "#1e2f5c",
  indigo: "#262a5e", violet: "#2e1f5a", fuchsia: "#4a1450",
};

export function paleta(primary: string, accent?: string): Paleta {
  const { fam } = brandFamily(primary, accent);
  const [acc, accInk] = ACC[fam.n] ?? ["#1F7BFF", "#ffffff"];
  const ivory = "#f4f0e8";
  // jeśli logo samo jest głębokie (granat, butelkowa zieleń, bordo) - bierzemy dokładnie ten kolor jako 30%
  const p = hsl(primary);
  const second = p.l < 0.32 && p.s > 0.18 ? primary : SECOND[fam.n] ?? "#1e2f5c";
  return { ivory, second, acc, accInk };
}
