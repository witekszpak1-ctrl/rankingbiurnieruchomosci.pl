import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { safeFetch } from "./analiza/fetch";
import { copyOne, photoDir, SAFE_FILE } from "./zdjecia";
import type { Site } from "./types";

/**
 * Zdjęcie do nagłówka wybieramy po prawdziwym rozmiarze pliku, nie po adresie (Witek 8.12: "ma być ostre, sprawdzaj na telefonie").
 * Kandydaci: zdjęcia ofert biura, potem galeria ze starej strony. Liczy się szerokość co najmniej MIN_W i poziomy kadr.
 * Gdy żadne nie ma MIN_W, bierzemy największe od MIN_W_ZAPAS; mniejsze zdjęcie rozmywa się na telefonie, wtedy nagłówek bez zdjęcia.
 */
const MIN_W = 1100;
const MIN_W_ZAPAS = 800;
const MAX_CANDIDATES = 16;

async function bytesOf(slug: string, src: string): Promise<Buffer | null> {
  const local = src.match(/^\/api\/zdjecia\/([a-z0-9-]+)\/([^/?#]+)$/);
  if (local) {
    if (local[1] !== slug || !SAFE_FILE.test(local[2])) return null;
    return readFile(path.join(photoDir(slug), local[2])).catch(() => null);
  }
  if (!/^https:\/\//.test(src)) return null;
  try {
    const r = await safeFetch(src, { maxBytes: 6 * 1024 * 1024, timeoutMs: 15_000, accept: "image/avif,image/webp,image/*;q=0.8", raw: true });
    return r.status < 400 && r.raw ? Buffer.from(r.raw) : null;
  } catch {
    return null;
  }
}

async function sizeOf(slug: string, src: string): Promise<{ w: number; h: number } | null> {
  const buf = await bytesOf(slug, src);
  if (!buf) return null;
  try {
    const m = await sharp(buf).metadata();
    return m.width && m.height ? { w: m.width, h: m.height } : null;
  } catch {
    return null;
  }
}

/** Najostrzejsze poziome zdjęcie z kandydatów (adres lokalny /api/zdjecia/...), albo null, gdy żadne nie jest dość duże. */
export async function pickHeroPhoto(slug: string, candidates: string[]): Promise<string | null> {
  // Programy do ofert podają rozmiar w adresie (np. ..._880_450_1_1_1.jpg): próbujemy najpierw większej wersji.
  const bigger = candidates.flatMap((c) => (/_\d{3,4}_\d{3,4}_\d_\d_\d\.(jpe?g|webp)$/i.test(c) ? [c.replace(/_\d{3,4}_\d{3,4}_(\d)_/, "_1920_1080_$1_")] : []));
  const uniq = [...new Set([...bigger, ...candidates].filter(Boolean))].filter((x) => !/logo|szyld|baner|banner|favicon|icon|zglos|zgłoś|button|btn|przycisk|\.(gif|svg)(\?|$)/i.test(x)).slice(0, MAX_CANDIDATES);
  let best: { src: string; w: number } | null = null;
  for (const src of uniq) {
    const s = await sizeOf(slug, src);
    if (!s || s.w < MIN_W_ZAPAS || s.w / s.h < 1.2 || s.w / s.h > 2.6) continue;
    if (!best || s.w > best.w) best = { src, w: s.w };
    if (best.w >= MIN_W * 1.5) break;
  }
  if (!best) return null;
  return best.src.startsWith("http") ? ((await copyOne(slug, best.src)) ?? best.src) : best.src;
}

/** Ustawia zdjęcie w nagłówku strony (układ "foto"), gdy nagłówek nie ma jeszcze ostrego zdjęcia. */
export async function withSharpHero(site: Site, extra: string[]): Promise<Site> {
  const hero = site.blocks.find((b) => b.type === "hero");
  if (!hero || hero.type !== "hero") return site;
  const gallery = site.blocks.flatMap((b) => (b.type === "galeria" ? b.photos.map((p) => p.src) : []));
  const photo = await pickHeroPhoto(site.slug, [...extra, ...(hero.photo ? [hero.photo] : []), ...gallery]);
  if (!photo) {
    if (!hero.photo) return site;
    // Dotychczasowe zdjęcie za małe (rozmyte na telefonie): nagłówek bez zdjęcia.
    const blocks = site.blocks.map((b) => (b === hero ? { ...hero, variant: "split" as const, photo: undefined } : b));
    return { ...site, blocks, theme: site.theme.design ? { ...site.theme, design: { ...site.theme.design, hero: "split" } } : site.theme };
  }
  const blocks = site.blocks.map((b) => (b === hero ? { ...hero, variant: "foto" as const, photo } : b));
  return { ...site, blocks, theme: site.theme.design ? { ...site.theme, design: { ...site.theme.design, hero: "foto" } } : site.theme };
}
