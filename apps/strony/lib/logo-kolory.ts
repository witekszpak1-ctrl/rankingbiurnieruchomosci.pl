import sharp from "sharp";
import { safeFetch } from "./analiza/fetch";

/**
 * Kolory z logo biura: tło, na którym logo jest narysowane (czarny prostokąt, biały, przezroczyste) i najmocniejszy kolor
 * marki (np. czerwony dach). Strona bierze z tego kolor menu (logo na czarnym tle = czarne menu) i kolor wyróżnień,
 * zamiast zgadywać je z tekstu.
 */
export type LogoColors = {
  /** Kolor tła logo albo null, gdy logo jest przezroczyste albo tło nie jest jednolite. */
  bg: string | null;
  /** Najbardziej nasycony kolor w logo (marka), null gdy logo jest czarno-białe. */
  brand: string | null;
};

const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");

function hsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return [(h * 60 + 360) % 360, max ? d / max : 0, max / 255];
}

/** Analiza pikseli logo (RGBA, w*h). Wydzielone, żeby dało się sprawdzić testem bez sieci. */
export function colorsFromPixels(px: Uint8Array | Buffer, w: number, h: number): LogoColors {
  const at = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return [px[i], px[i + 1], px[i + 2], px[i + 3]] as const;
  };
  // Tło: piksele z ramki obrazka. Jednolite, gdy co najmniej 80% jest bliskich średniej i nieprzezroczystych.
  const border: (readonly [number, number, number, number])[] = [];
  for (let x = 0; x < w; x++) border.push(at(x, 0), at(x, h - 1));
  for (let y = 1; y < h - 1; y++) border.push(at(0, y), at(w - 1, y));
  const opaque = border.filter((p) => p[3] > 200);
  let bg: string | null = null;
  if (opaque.length >= border.length * 0.8) {
    const avg = [0, 1, 2].map((k) => opaque.reduce((s, p) => s + p[k], 0) / opaque.length);
    const close = opaque.filter((p) => Math.abs(p[0] - avg[0]) + Math.abs(p[1] - avg[1]) + Math.abs(p[2] - avg[2]) < 60).length;
    if (close >= opaque.length * 0.8) bg = hex(avg[0], avg[1], avg[2]);
  }
  // Marka: nasycone piksele (bez tła), grupowane po odcieniu w 12 przedziałach; bierzemy najliczniejszy.
  // Najpierw tylko jasne i mocno nasycone (krawędzie po kompresji JPEG są ciemniejsze i zaniżają kolor), potem łagodniej.
  const brandAt = (minS: number, minV: number) => {
    const bins = Array.from({ length: 12 }, () => ({ n: 0, r: 0, g: 0, b: 0 }));
    for (let i = 0; i < w * h; i++) {
      if (px[i * 4 + 3] < 200) continue;
      const r = px[i * 4];
      const g = px[i * 4 + 1];
      const b = px[i * 4 + 2];
      const [hue, s, v] = hsv(r, g, b);
      if (s < minS || v < minV) continue;
      const bin = bins[Math.floor(hue / 30) % 12];
      bin.n++;
      bin.r += r;
      bin.g += g;
      bin.b += b;
    }
    const top = bins.reduce((a, b) => (b.n > a.n ? b : a));
    return top.n >= w * h * 0.008 ? hex(top.r / top.n, top.g / top.n, top.b / top.n) : null;
  };
  const brand = brandAt(0.6, 0.6) ?? brandAt(0.45, 0.3);
  return { bg, brand };
}

export async function logoColors(url: string | null | undefined): Promise<LogoColors | null> {
  if (!url || !/^https:\/\//.test(url) || /\.svg(\?|$)/i.test(url)) return null;
  try {
    const r = await safeFetch(url, { maxBytes: 3_000_000, timeoutMs: 10_000, accept: "image/*", raw: true });
    if (r.status >= 400 || !r.raw) return null;
    const { data, info } = await sharp(r.raw).ensureAlpha().resize(64, 64, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
    return colorsFromPixels(data, info.width, info.height);
  } catch {
    return null;
  }
}
