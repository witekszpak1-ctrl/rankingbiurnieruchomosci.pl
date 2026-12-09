import { promises as fs } from "node:fs";
import path from "node:path";
import { safeFetch } from "./analiza/fetch";
import { docBase } from "./analiza/parse";
import { dataDir, db } from "./db";
import { slugify } from "./text";

/**
 * Oferty nieruchomości na stronie biura: klient dodaje je w panelu (zakładka Oferty) albo importuje z linków do ogłoszeń
 * (Otodom, OLX, Morizon, Gratka, własna stara strona) i z pliku CSV. Każda oferta ma własną podstronę /oferty/<id>,
 * a strona główna pokazuje najnowsze w bloku "Oferty" zamiast przykładowych.
 * Zdjęcia: adresy z importu albo pliki wgrane w panelu (katalog zdjecia/ na wolumenie, serwowane przez /api/zdjecie/<plik>).
 */

export type ListingKind = "mieszkanie" | "dom" | "dzialka" | "lokal" | "inne";
export type ListingDeal = "sprzedaz" | "wynajem";
export type ListingStatus = "aktywna" | "ukryta" | "sprzedana";

export type Listing = {
  id: string;
  slug: string; // strona, do której należy oferta
  title: string;
  kind: ListingKind;
  deal: ListingDeal;
  price: number | null; // zł
  area: number | null; // m2
  rooms: number | null;
  place: string; // miasto, dzielnica, ulica
  description: string;
  photos: string[]; // adresy https albo /api/zdjecie/<id>
  status: ListingStatus;
  source: "panel" | "import" | "skan";
  sourceUrl: string;
  createdAt: number;
  updatedAt: number;
};

export const KINDS: { id: ListingKind; label: string }[] = [
  { id: "mieszkanie", label: "Mieszkanie" },
  { id: "dom", label: "Dom" },
  { id: "dzialka", label: "Działka" },
  { id: "lokal", label: "Lokal" },
  { id: "inne", label: "Inne" },
];
export const DEALS: { id: ListingDeal; label: string }[] = [
  { id: "sprzedaz", label: "Sprzedaż" },
  { id: "wynajem", label: "Wynajem" },
];
export const LISTING_STATUSES: { id: ListingStatus; label: string }[] = [
  { id: "aktywna", label: "Na stronie" },
  { id: "ukryta", label: "Ukryta" },
  { id: "sprzedana", label: "Sprzedana / wynajęta" },
];

export const MAX_LISTINGS = 500;
export const MAX_PHOTOS = 20;

const newId = () => crypto.randomUUID().slice(0, 12);

/** Adres podstrony oferty: krótki identyfikator i czytelna końcówka z tytułu. */
export const listingPath = (l: Pick<Listing, "id" | "title">) => `${l.id}-${slugify(l.title).slice(0, 60)}`.replace(/-+$/, "");
export const idFromPath = (p: string) => p.slice(0, 12);

export async function listListings(slug: string): Promise<Listing[]> {
  const rows = await db.list<Listing>("listing", { slug, limit: MAX_LISTINGS });
  return rows.map((r) => r.data).sort((a, b) => b.createdAt - a.createdAt);
}

/** Oferty widoczne na stronie: aktywne najpierw, potem sprzedane (z dopiskiem), bez ukrytych. */
export async function publicListings(slug: string): Promise<Listing[]> {
  const all = await listListings(slug);
  return [...all.filter((l) => l.status === "aktywna"), ...all.filter((l) => l.status === "sprzedana")];
}

export async function getListing(slug: string, id: string): Promise<Listing | null> {
  const row = await db.get<Listing>("listing", id);
  return row && row.data.slug === slug ? row.data : null;
}

export type ListingInput = Partial<Omit<Listing, "id" | "slug" | "createdAt" | "updatedAt">>;

export async function saveListing(slug: string, id: string | null, input: ListingInput): Promise<Listing> {
  const prev = id ? await getListing(slug, id) : null;
  const now = Date.now();
  const l: Listing = {
    id: prev?.id ?? newId(),
    slug,
    title: "",
    kind: "mieszkanie",
    deal: "sprzedaz",
    price: null,
    area: null,
    rooms: null,
    place: "",
    description: "",
    photos: [],
    status: "aktywna",
    source: "panel",
    sourceUrl: "",
    ...prev,
    ...stripUndefined(input),
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };
  l.title = l.title.trim().slice(0, 140) || "Oferta";
  l.photos = l.photos.slice(0, MAX_PHOTOS);
  await db.put<Listing>("listing", l.id, slug, l, l.createdAt);
  return l;
}

export async function removeListing(slug: string, id: string): Promise<boolean> {
  const l = await getListing(slug, id);
  if (!l) return false;
  await Promise.all(l.photos.filter((p) => p.startsWith("/api/zdjecie/")).map(removePhoto));
  return db.remove("listing", id);
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

// ---------- Zdjęcia wgrane w panelu ----------

/** Pliki zdjęć leżą na trwałym wolumenie obok danych (katalog zdjecia/), nie w bazie, żeby nie puchła. */
export const MAX_PHOTO_BYTES = 6 * 1024 * 1024;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const photoDir = () => path.join(dataDir(), "zdjecia");

export async function addPhoto(type: string, bytes: Uint8Array): Promise<string> {
  const ext = EXT[type];
  if (!ext) throw new Error("Zdjęcie musi być w formacie JPG, PNG albo WEBP.");
  await fs.mkdir(photoDir(), { recursive: true });
  const name = `${crypto.randomUUID().replace(/-/g, "")}.${ext}`;
  await fs.writeFile(path.join(photoDir(), name), bytes);
  return `/api/zdjecie/${name}`;
}

export async function readPhoto(name: string): Promise<{ type: string; bytes: Buffer } | null> {
  const m = name.match(/^([a-f0-9]{32})\.(jpg|png|webp)$/);
  if (!m) return null;
  try {
    const bytes = await fs.readFile(path.join(photoDir(), name));
    const type = Object.entries(EXT).find(([, e]) => e === m[2])![0];
    return { type, bytes };
  } catch {
    return null;
  }
}

export async function removePhoto(url: string): Promise<void> {
  const name = url.split("/").pop() ?? "";
  if (/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(name)) await fs.rm(path.join(photoDir(), name), { force: true });
}

// ---------- Wyświetlanie ----------

const zl = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0 });
export const priceText = (l: Pick<Listing, "price" | "deal">) => (l.price ? `${zl.format(l.price)} zł${l.deal === "wynajem" && l.price < 60000 ? " / mies." : ""}` : "Cena do uzgodnienia");
export const areaText = (l: Pick<Listing, "area">) => (l.area ? `${l.area.toLocaleString("pl-PL")} m²` : "");
export const kindLabel = (k: ListingKind) => KINDS.find((x) => x.id === k)?.label ?? "Oferta";
export const dealLabel = (d: ListingDeal) => DEALS.find((x) => x.id === d)?.label ?? "";

// ---------- Odczyt liczb z tekstu ----------

/** "450 000 zł", "1.250.000,00 PLN", "2 500 zł/mc" -> liczba złotych. */
export function parsePrice(s: unknown): number | null {
  if (typeof s === "number") return Number.isFinite(s) && s > 0 ? Math.round(s) : null;
  if (typeof s !== "string") return null;
  const m = s.replace(/ /g, " ").match(/\d[\d\s.,]*/);
  if (!m) return null;
  let t = m[0].trim().replace(/\s/g, "");
  t = t.replace(/[.,]\d{1,2}$/, ""); // grosze
  t = t.replace(/[.,]/g, "");
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** "54,3 m²", "54.3", 54.3 -> 54.3 */
export function parseArea(s: unknown): number | null {
  if (typeof s === "number") return Number.isFinite(s) && s > 0 ? Math.round(s * 100) / 100 : null;
  if (typeof s !== "string") return null;
  const m = s.replace(/ /g, " ").match(/(\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  const n = Number(m[1].replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function guessKind(text: string): ListingKind {
  const t = text.toLowerCase();
  if (/działk|dzialk|grunt/.test(t)) return "dzialka";
  if (/\bdom\b|domu|bliźniak|blizniak|szeregow|willa/.test(t)) return "dom";
  if (/lokal|biur|magazyn|hal[ai]\b|usługow|uslugow/.test(t)) return "lokal";
  if (/mieszkan|kawalerk|apartament|\bm[2-5]\b|pokoj/.test(t)) return "mieszkanie";
  return "inne";
}

export const guessDeal = (text: string): ListingDeal => (/wynaj|najem|do wynaj|\/mc|mies/i.test(text) ? "wynajem" : "sprzedaz");

// ---------- Import z linku do ogłoszenia ----------

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

function meta(html: string, prop: string): string {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  const c = tag?.match(/content=["']([^"']*)["']/i)?.[1];
  return c ? decode(c).trim() : "";
}

function allMeta(html: string, prop: string): string[] {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*>`, "gi");
  return [...html.matchAll(re)].map((m) => decode(m[0].match(/content=["']([^"']*)["']/i)?.[1] ?? "")).filter(Boolean);
}

function jsonLd(html: string): unknown[] {
  const out: unknown[] = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const v = JSON.parse(m[1].trim());
      const flat = (x: unknown) => (Array.isArray(x) ? x : x && typeof x === "object" && "@graph" in x ? ((x as { "@graph": unknown[] })["@graph"] ?? []) : [x]);
      out.push(...flat(v));
    } catch {
      /* zły JSON-LD pomijamy */
    }
  }
  return out;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const imgs = (v: unknown): string[] => (Array.isArray(v) ? v.flatMap(imgs) : typeof v === "string" ? [v] : v && typeof v === "object" && "url" in v ? imgs((v as { url: unknown }).url) : []);

/** Dane ogłoszenia z Otodom (__NEXT_DATA__ -> props.pageProps.ad). */
function otodom(html: string): ListingInput | null {
  const raw = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if (!raw) return null;
  try {
    const ad = JSON.parse(raw)?.props?.pageProps?.ad;
    if (!ad) return null;
    const chars: { key?: string; value?: string; localizedValue?: string }[] = ad.characteristics ?? [];
    const ch = (k: string) => chars.find((c) => c.key === k);
    const loc = ad.location?.address;
    const place = [loc?.street?.name, loc?.district?.name, loc?.city?.name].filter(Boolean).join(", ");
    const desc = str(ad.description).replace(/<[^>]+>/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    return {
      title: str(ad.title),
      price: parsePrice(ch("price")?.value ?? ad.target?.Price),
      area: parseArea(ch("m")?.value ?? ad.target?.Area),
      rooms: parsePrice(ch("rooms_num")?.value ?? ad.target?.Rooms_num?.[0]) ?? null,
      place,
      description: decode(desc),
      photos: (ad.images ?? []).map((i: { large?: string; medium?: string }) => i.large ?? i.medium).filter(Boolean),
      deal: /rent/i.test(str(ad.target?.OfferType)) ? "wynajem" : "sprzedaz",
    };
  } catch {
    return null;
  }
}

/** Zdjęcia z tagów <img> (src, data-src, data-lazy), bez logo, ikon i banerów. */
function galleryImgs(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    const src = tag.match(/\b(?:data-src|data-lazy-src|data-original|data-lazy|src)\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
    if (!/\.(jpe?g|webp)(\?|$)/i.test(src)) continue;
    if (/logo|icon|ikon|banner|baner|sprite|flag|avatar|agent|pracownik|herb|certyfikat|partner|mapa\.|\/gfx\//i.test(src + " " + tag)) continue;
    out.push(decode(src));
    if (out.length >= 12) break;
  }
  return out;
}

/** Wspólny odczyt: JSON-LD (Offer, Product, Residence, Accommodation), potem znaczniki og:, potem tekst strony. */
export function parseListingHtml(html: string, url: string): ListingInput {
  const fromOtodom = /otodom\.pl/i.test(url) ? otodom(html) : null;
  const ld = jsonLd(html).filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"));
  const item = ld.find((x) => /Offer|Product|Residence|Apartment|House|SingleFamilyResidence|Accommodation|RealEstateListing/i.test(str(x["@type"]))) ?? null;
  const offer = (item?.offers ?? (item && /Offer/i.test(str(item["@type"])) ? item : null)) as Record<string, unknown> | null;
  const offerObj = Array.isArray(offer) ? (offer[0] as Record<string, unknown>) : offer;
  const rawTitle = fromOtodom?.title || str(item?.name) || meta(html, "og:title") || decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "").trim();
  // Ogólny tytuł strony ("Strona szczegółów oferty | Biuro") nic nie mówi: bierzemy pierwszy niepusty nagłówek H1.
  const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => decode(m[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").replace(/\s*[-–|]\s*$/, "").trim()).find((x) => x.length >= 6) ?? "";
  const title = /szczeg|strona oferty|^oferta\b|^details/i.test(rawTitle) && h1 ? h1 : rawTitle;
  const description = fromOtodom?.description || str(item?.description) || meta(html, "og:description") || meta(html, "description");
  const pageText = decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").slice(0, 20000);
  const text = `${title} ${description}`;
  const photos = [
    ...(fromOtodom?.photos ?? []),
    ...imgs(item?.image),
    ...allMeta(html, "og:image"),
  ];
  // Strony z programów biur (Asari, Galactica itp.) często nie mają og:image - bierzemy zdjęcia z galerii.
  if (photos.length < 2) photos.push(...galleryImgs(html));
  const base = docBase(html, url);
  const photoUrls = photos
    .map((p) => {
      try {
        return new URL(p, base).toString();
      } catch {
        return "";
      }
    })
    .filter((p) => /^https:\/\//.test(p));
  const priceMeta = meta(html, "product:price:amount") || meta(html, "og:price:amount");
  const area = fromOtodom?.area ?? parseArea(str((item?.floorSize as Record<string, unknown> | undefined)?.value)) ?? parseArea(text.match(/(\d+(?:[.,]\d+)?)\s*(?:m2|m²|mkw)/i)?.[0] ?? null) ?? parseArea(pageText.match(/(?:powierzchni[aą]?\W{0,12})?(\d+(?:[.,]\d+)?)\s*(?:m2|m²|mkw)(?!\w)/i)?.[0] ?? null);
  const roomsTxt = text.match(/(\d+)\s*-?\s*pok/i)?.[1];
  return {
    title: title
      .replace(/\s*[|\-–]\s*(Otodom|OLX|Morizon|Gratka|Nieruchomości-online).*$/i, "")
      .replace(/^\s*(Szczegóły( oferty)?|Oferta|Details)\s*[-–:|]\s*/i, "")
      .replace(/,?\s*(Numer|Nr\.?) oferty:?\s*[\w/-]+\s*$/i, "")
      .slice(0, 140),
    description: description.slice(0, 6000),
    price: fromOtodom?.price ?? parsePrice(offerObj?.price) ?? parsePrice(priceMeta) ?? parsePrice(text.match(/\d[\d\s.,]*\s*(?:zł|zl|pln)/i)?.[0] ?? null) ?? parsePrice(pageText.match(/cena\W{0,3}(\d[\d\s.,]*\s*(?:zł|zl|pln))/i)?.[1] ?? null),
    area,
    rooms: fromOtodom?.rooms ?? (item?.numberOfRooms != null ? parsePrice(item.numberOfRooms) : roomsTxt ? Number(roomsTxt) : null),
    place: fromOtodom?.place || str((item?.address as Record<string, unknown> | undefined)?.addressLocality) || "",
    photos: [...new Set(photoUrls)].slice(0, MAX_PHOTOS),
    kind: guessKind(text),
    deal: fromOtodom?.deal ?? guessDeal(text),
    sourceUrl: url,
  };
}

/** Galerie z miniaturami (".../thumb_x.jpg", "..._thumb.jpg"): gdy pełna wersja istnieje, podmieniamy wszystkie zdjęcia na pełne. */
async function fullSizePhotos(photos: string[]): Promise<string[]> {
  const big = (u: string) => u.replace(/\/thumbs?[_-]/i, "/").replace(/\/thumbs?\//i, "/").replace(/[_-](thumb|small|min)(\.\w+)$/i, "$2");
  const first = photos.find((p) => big(p) !== p);
  if (!first) return photos;
  try {
    const r = await safeFetch(big(first), { maxBytes: 8_000_000, timeoutMs: 12_000, accept: "image/*", raw: true });
    if (r.status < 400 && /^image\//i.test(r.contentType) && (r.raw?.length ?? 0) > 8000) return photos.map(big);
  } catch {}
  return photos;
}

export type ImportResult = { ok: Listing[]; failed: { url: string; why: string }[] };

/** Import ogłoszeń z linków (najwyżej 20 naraz). Ten sam link drugi raz aktualizuje ofertę, a nie dubluje. */
export async function importFromUrls(slug: string, urls: string[], source: Listing["source"] = "import"): Promise<ImportResult> {
  const existing = await listListings(slug);
  const res: ImportResult = { ok: [], failed: [] };
  for (const url of [...new Set(urls)].slice(0, 20)) {
    try {
      const r = await safeFetch(url, { maxBytes: 3_000_000, timeoutMs: 15_000, accept: "text/html,*/*" });
      if (r.status >= 400) throw new Error(r.status === 403 ? "portal zablokował pobieranie" : `błąd ${r.status}`);
      const data = parseListingHtml(r.body, r.url);
      data.photos = await fullSizePhotos(data.photos ?? []);
      if (!data.title) throw new Error("nie znaleźliśmy tytułu ogłoszenia");
      const prev = existing.find((l) => l.sourceUrl === url || l.sourceUrl === r.url);
      res.ok.push(await saveListing(slug, prev?.id ?? null, { ...data, source, status: prev?.status ?? "aktywna" }));
    } catch (e) {
      res.failed.push({ url, why: (e as Error).name === "TimeoutError" ? "strona nie odpowiedziała" : (e as Error).message });
    }
  }
  return res;
}

// ---------- Import z pliku CSV ----------

/** Kolumny rozpoznajemy po nazwach w pierwszym wierszu (polskie albo angielskie), separator ; albo , albo tab. */
const COLS: Record<keyof ListingInput & string, RegExp> = {
  title: /^(tytu|nazwa|title)/i,
  price: /^(cena|price)/i,
  area: /^(metra|powierz|area|m2)/i,
  rooms: /^(pokoj|pokoi|rooms)/i,
  place: /^(miejsc|lokaliz|miasto|adres|place|city|location)/i,
  description: /^(opis|desc)/i,
  photos: /^(zdj|foto|photo|images?)/i,
  kind: /^(rodzaj|typ|kind|type)/i,
  deal: /^(transakc|deal|sprzeda|oferta)/i,
  status: /^status/i,
  source: /^$/,
  sourceUrl: /^(link|url|adres www)/i,
};

export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const sep = [";", "\t", ","].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

export function csvToInputs(text: string): ListingInput[] {
  const rows = parseCsv(text.replace(/^﻿/, ""));
  if (rows.length < 2) return [];
  const head = rows[0].map((h) => h.trim());
  const idx = Object.fromEntries(Object.entries(COLS).map(([k, re]) => [k, head.findIndex((h) => h && re.test(h))])) as Record<string, number>;
  const get = (r: string[], k: string) => (idx[k] >= 0 ? (r[idx[k]] ?? "").trim() : "");
  return rows
    .slice(1, MAX_LISTINGS + 1)
    .map((r) => {
      const title = get(r, "title");
      const text = `${title} ${get(r, "kind")} ${get(r, "deal")}`;
      return {
        title,
        price: parsePrice(get(r, "price")),
        area: parseArea(get(r, "area")),
        rooms: parsePrice(get(r, "rooms")),
        place: get(r, "place"),
        description: get(r, "description"),
        photos: get(r, "photos")
          .split(/[\s|,;]+/)
          .filter((p) => /^https:\/\//.test(p))
          .slice(0, MAX_PHOTOS),
        kind: guessKind(text),
        deal: guessDeal(text),
        sourceUrl: get(r, "sourceUrl"),
        source: "import" as const,
      };
    })
    .filter((x) => x.title);
}
