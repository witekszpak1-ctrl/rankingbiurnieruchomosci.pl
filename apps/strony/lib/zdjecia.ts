import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { safeFetch } from "./analiza/fetch";
import { dataDir } from "./db";
import type { Site } from "./types";

/**
 * Zdjęcia ofert i galerii kopiujemy ze starej strony do siebie (katalog danych, /data/zdjecia/<slug>/), żeby nowa strona
 * nie zależała od starej (po przeniesieniu domeny stare adresy przestaną działać). Serwuje je /api/zdjecia/<slug>/<plik>.
 */

const MAX_BYTES = 6 * 1024 * 1024;
const CONCURRENCY = 6;

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
export const TYPE_BY_EXT: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" };

/** Rodzaj obrazka po pierwszych bajtach (nie wierzymy nagłówkom cudzego serwera). */
export function photoType(b: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (b.length >= 12 && ascii(4, 8) === "ftyp" && /avi[fs]/.test(ascii(8, 12))) return "image/avif";
  return null;
}

export const photoDir = (slug: string) => path.join(dataDir(), "zdjecia", slug);
export const SAFE_FILE = /^[0-9a-f]{20}\.(jpg|png|webp|avif)$/;

export async function copyOne(slug: string, url: string): Promise<string | null> {
  try {
    const r = await safeFetch(url, { maxBytes: MAX_BYTES + 1, timeoutMs: 20_000, accept: "image/avif,image/webp,image/*;q=0.8", raw: true });
    const buf = r.raw;
    if (r.status >= 400 || !buf || buf.length > MAX_BYTES || buf.length < 2000) return null;
    const type = photoType(buf);
    if (!type) return null;
    const file = `${createHash("sha1").update(url).digest("hex").slice(0, 20)}.${EXT[type]}`;
    await mkdir(photoDir(slug), { recursive: true });
    await writeFile(path.join(photoDir(slug), file), buf);
    return `/api/zdjecia/${slug}/${file}`;
  } catch {
    return null;
  }
}

/** Kopiuje zdjęcia ofert i galerii strony; podmienia adresy na nasze. Zdjęcie, którego nie da się pobrać, zostaje pominięte. */
export async function localizePhotos(site: Site): Promise<{ copied: number; failed: number }> {
  const urls = new Set<string>();
  for (const b of site.blocks) {
    if (b.type === "oferty") for (const o of b.items) if (o.photo?.startsWith("http")) urls.add(o.photo);
    if (b.type === "galeria") for (const p of b.photos) if (p.src.startsWith("http")) urls.add(p.src);
  }
  const list = [...urls];
  const map = new Map<string, string | null>();
  for (let i = 0; i < list.length; i += CONCURRENCY) {
    const part = list.slice(i, i + CONCURRENCY);
    const got = await Promise.all(part.map((u) => copyOne(site.slug, u)));
    part.forEach((u, j) => map.set(u, got[j]));
  }
  for (const b of site.blocks) {
    if (b.type === "oferty") for (const o of b.items) if (o.photo && map.has(o.photo)) o.photo = map.get(o.photo) ?? undefined;
    if (b.type === "galeria") b.photos = b.photos.flatMap((p) => (map.has(p.src) ? (map.get(p.src) ? [{ ...p, src: map.get(p.src)! }] : []) : [p]));
  }
  site.blocks = site.blocks.filter((b) => b.type !== "galeria" || b.photos.length >= 3);
  const copied = [...map.values()].filter(Boolean).length;
  return { copied, failed: map.size - copied };
}

export async function readPhoto(slug: string, file: string): Promise<{ data: Buffer; type: string } | null> {
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug) || !SAFE_FILE.test(file)) return null;
  try {
    const data = await readFile(path.join(photoDir(slug), file));
    return { data, type: TYPE_BY_EXT[file.split(".").pop()!] };
  } catch {
    return null;
  }
}

/** Szerokości pomniejszonych zdjęć (srcset w demach, PageSpeed na telefonie). */
export const PHOTO_WIDTHS = [240, 360, 480, 720, 840, 960, 1080, 1280] as const;

/**
 * Zdjęcie pomniejszone do szerokości w (webp). Robione raz i trzymane obok oryginału jako <skrót>-w<w>.webp.
 * Gdy oryginał jest węższy, oddajemy oryginał.
 */
export async function readPhotoResized(slug: string, file: string, w: number): Promise<{ data: Buffer; type: string } | null> {
  if (!(PHOTO_WIDTHS as readonly number[]).includes(w)) return readPhoto(slug, file);
  const orig = await readPhoto(slug, file);
  if (!orig) return null;
  const cache = path.join(photoDir(slug), `${file.split(".")[0]}-w${w}.webp`);
  try {
    return { data: await readFile(cache), type: "image/webp" };
  } catch {}
  try {
    const { default: sharp } = await import("sharp");
    const meta = await sharp(orig.data).metadata();
    if (!meta.width || meta.width <= w) return orig;
    const data = await sharp(orig.data).resize({ width: w }).webp({ quality: 72 }).toBuffer();
    await writeFile(cache, data).catch(() => {});
    return { data, type: "image/webp" };
  } catch {
    return orig;
  }
}

/**
 * Logo firmy u nas (Witek 9.12: logo z cudzej strony potrafiło się nie wczytać). Pobieramy raz z adresu logo strony,
 * trzymamy w /data/zdjecia/<slug>/logo.<ext>. SVG sprawdzamy, czy to obrazek bez skryptów.
 */
const LOGO_EXT: Record<string, string> = { ...EXT, "image/svg+xml": "svg" };
export async function readLogo(slug: string, url: string): Promise<{ data: Buffer; type: string } | null> {
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug)) return null;
  const key = createHash("sha1").update(url).digest("hex").slice(0, 12);
  for (const [type, ext] of Object.entries(LOGO_EXT)) {
    try {
      return { data: await readFile(path.join(photoDir(slug), `logo-${key}.${ext}`)), type };
    } catch {}
  }
  try {
    const r = await safeFetch(url, { maxBytes: 2 * 1024 * 1024, timeoutMs: 15_000, accept: "image/*", raw: true });
    if (r.status >= 400 || !r.raw || r.raw.length < 60) return null;
    const buf = Buffer.from(r.raw);
    let type = photoType(buf);
    if (!type) {
      const txt = buf.subarray(0, 4000).toString("utf8");
      if (/<svg[\s>]/i.test(txt) && !/<script|on[a-z]+\s*=|javascript:|<foreignObject/i.test(buf.toString("utf8"))) type = "image/svg+xml";
    }
    if (!type) return null;
    await mkdir(photoDir(slug), { recursive: true });
    await writeFile(path.join(photoDir(slug), `logo-${key}.${LOGO_EXT[type]}`), buf);
    return { data: buf, type };
  } catch {
    return null;
  }
}
