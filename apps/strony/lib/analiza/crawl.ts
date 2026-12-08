import { safeFetch } from "./fetch";
import { docBase, attr, decode, htmlText, internalLinks, links, parsePage } from "./parse";

/**
 * Pełny przegląd starej strony przy zleceniu nowej (nie przy darmowej analizie): wszystkie podstrony z mapy strony
 * i z linków (najwyżej MAX_PAGES), a z nich oferty (cena, metraż, miejsce, zdjęcia, link), formularze z polami
 * i zdjęcia firmy. Z tego generator robi nową stronę, a kontrola kompletności sprawdza, czy niczego nie zgubiliśmy.
 */

export const MAX_PAGES = 120;
const CONCURRENCY = 6;

export type PageKind = "glowna" | "oferta" | "lista-ofert" | "kontakt" | "o-nas" | "uslugi" | "blog" | "inna";
export type CrawledPage = { url: string; title: string; kind: PageKind; text: string };
export type OfferInfo = { title: string; price: string; area: string; place: string; rooms: string; photos: string[]; url: string };
export type FormField = { label: string; type: "text" | "textarea" | "select" | "number" | "email" | "tel" | "date" | "checkbox"; options: string[]; required: boolean };
export type FormInfo = { url: string; title: string; button: string; fields: FormField[] };
export type SiteInventory = {
  crawledAt: number;
  pages: CrawledPage[];
  offers: OfferInfo[];
  forms: FormInfo[];
  photos: string[]; // zdjęcia z całej strony (bez zdjęć ofert), w kolejności pojawienia się
  limitReached: boolean; // strona ma więcej podstron, niż przeglądamy
  failed: number; // podstrony, których nie udało się pobrać
};

const SKIP = /\.(pdf|jpe?g|png|gif|webp|avif|svg|zip|rar|docx?|xlsx?|pptx?|mp4|mp3|css|js|xml|ico)(\?|$)|\/(wp-admin|wp-login|wp-json|feed|cart|koszyk|checkout|my-account|login|logowanie|rejestracja)\b|[?&](replytocom|share|print|lang)=|\/(tag|author|autor)\/|^https?:\/\/[^/]+\/(en|de|uk|ua|ru|fr|es|it|nl|cs|sk|he|zh|angebote|offers)(\/|$)|\b(for-rent|for-sale|zu-vermieten|zu-verkaufen|vermieten|hallen-for|halls-for)\b/i;

const hostKey = (u: string) => {
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};

function normalize(u: string): string {
  const x = new URL(u);
  x.hash = "";
  for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|sort|order)/i.test(k)) x.searchParams.delete(k);
  return x.toString().replace(/\/$/, "");
}

/** Adresy z mapy strony (sitemap.xml, także indeks map), tylko z tej samej domeny. */
async function sitemapUrls(origin: string, host: string): Promise<string[]> {
  const out: string[] = [];
  const queue = [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`, `${origin}/wp-sitemap.xml`];
  const seen = new Set<string>();
  while (queue.length && seen.size < 8 && out.length < 2000) {
    const sm = queue.shift()!;
    if (seen.has(sm)) continue;
    seen.add(sm);
    const r = await safeFetch(sm, { timeoutMs: 10_000, maxBytes: 3_000_000, accept: "application/xml,text/xml,*/*" }).catch(() => null);
    if (!r || r.status !== 200 || !/<(urlset|sitemapindex)/i.test(r.body)) continue;
    const locs = [...r.body.matchAll(/<loc>\s*(?:<!\[CDATA\[)?([^<\]]+)/gi)].map((m) => decode(m[1].trim()));
    if (/<sitemapindex/i.test(r.body)) {
      // Najpierw mapy stron i ofert, potem reszta (posty bloga na końcu).
      locs.sort((a, b) => Number(/post|blog|news|aktual|tag|author|category/i.test(a)) - Number(/post|blog|news|aktual|tag|author|category/i.test(b)));
      queue.push(...locs.filter((l) => hostKey(l) === host));
    } else out.push(...locs.filter((l) => hostKey(l) === host));
  }
  return out;
}

const PRICE = /(?:(\d{1,3}(?:[\s. ]\d{3})+|\d{4,9})(?:[,.]\d{1,2})?|\d{1,4}(?:[,.]\d{1,3})?\s*(?:tys\.?|mln\.?))\s*(zł|pln|€|eur|euro|\$|usd)(?![\p{L}])/iu;
const AREA = /(\d{1,5}(?:[,.]\d{1,2})?)\s*(m²|m2|m\.?\s?kw|mkw)/i;
const LISTING_TITLE = /^(oferty|nasze oferty|aktualne|nieruchomości|wyniki|lista|szukaj|wyszukiwarka|mieszkania|domy|działki|lokale|hale|na sprzedaż|na wynajem|sprzedaż|wynajem|kupno|sprzedaj|kupuj|usługi|kontakt|o nas)\b|na sprzedaż$|na wynajem$|\(\d+ ofert/i;
/** Adres podstrony pojedynczej oferty: numer oferty (3+ cyfry) albo długi opisowy adres. */
const looksLikeOfferUrl = (url: string) => {
  const path = new URL(url).pathname;
  const last = path.split("/").filter(Boolean).pop() ?? "";
  return /\d{3,}/.test(path) || /oferta[,_\-/]?\d+/i.test(path) || last.length >= 30;
};
const ROOMS = /(\d{1,2})\s*(?:pokoje|pokoi|pokój|pok\.)/i;

function kindOf(url: string, title: string, text: string, isHome: boolean, offerLinks: number): PageKind {
  if (isHome) return "glowna";
  const s = `${new URL(url).pathname} ${title}`.toLowerCase();
  if (/kontakt|contact/.test(s)) return "kontakt";
  if (/o-nas|onas|o_nas|about|o-firmie|zespol|zespół|team/.test(s)) return "o-nas";
  if (/blog|poradnik|aktualnosci|aktualności|news|artykul/.test(s)) return "blog";
  const prices = text.match(new RegExp(PRICE.source, "giu"))?.length ?? 0;
  if (prices >= 3 || offerLinks >= 4) return "lista-ofert";
  if (prices >= 1 && AREA.test(text)) return "oferta";
  if (/oferta|oferty|nieruchomosc|mieszkani|dom[yu]?-|dzialk|lokal|sprzedaz|wynajem|uslug|usług|cennik/.test(s)) return /uslug|usług|cennik/.test(s) ? "uslugi" : "lista-ofert";
  return "inna";
}

/** Oferta z jej podstrony: tytuł z H1, cena, metraż, liczba pokoi, miejsce i zdjęcia. Null, gdy to nie wygląda na ofertę. */
export function offerFrom(html: string, url: string): OfferInfo | null {
  const p = parsePage(html, url);
  const h1 = p.h1.map((x) => x.replace(/\s*[-–|]\s*$/, "").trim()).find((x) => x.length >= 6);
  const title = h1 || p.title.split(/\s[|\-–—]\s/)[0] || "";
  if (/szczeg|strona oferty/i.test(title)) return null;
  if (!title || LISTING_TITLE.test(title) || !looksLikeOfferUrl(url)) return null;
  // Cena i metraż muszą być w tytule strony albo blisko nagłówka oferty (na liście ofert każda karta ma swoją cenę, ale tytuł jest ogólny).
  const text = htmlText(html, 30000);
  const at = text.indexOf(title.slice(0, 40));
  const near = `${p.title} ${at >= 0 ? text.slice(at, at + 5000) : text.slice(0, 5000)}`;
  const price = PRICE.exec(near);
  const area = AREA.exec(near);
  if (!price || !area) return null;
  const place =
    /(?:lokalizacja|miejscowość|miasto|adres|dzielnica|położenie)\s*:?\s*([\p{Lu}][\p{L} .,-]{2,60})/u.exec(text)?.[1]?.trim().replace(/[,.]$/, "") ?? "";
  const ogImg = /<meta[^>]+property=["']og:image["'][^>]*>/i.exec(html);
  const photos = [...new Set([ogImg ? attr(ogImg[0], "content") : "", ...p.photos].filter((x) => /^https?:\/\//.test(x)))].slice(0, 8);
  return {
    title: title.slice(0, 120),
    price: price[0].replace(/\s+/g, " ").trim(),
    area: `${area[1]} m²`,
    place: place.slice(0, 60),
    rooms: ROOMS.exec(text)?.[1] ?? "",
    photos,
    url,
  };
}

function fieldType(tag: string, kind: string): FormField["type"] {
  if (kind === "textarea") return "textarea";
  if (kind === "select") return "select";
  const t = attr(tag, "type").toLowerCase();
  if (["email", "tel", "number", "date", "checkbox"].includes(t)) return t as FormField["type"];
  return "text";
}

/** Formularze ze strony z polami (etykieta, rodzaj, opcje). Pomija wyszukiwarki, logowanie i zapis do newslettera. */
export function formsFrom(html: string, url: string, pageTitle: string): FormInfo[] {
  const out: FormInfo[] = [];
  for (const m of html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/gi)) {
    const inner = m[1];
    const labels = new Map<string, string>();
    for (const l of inner.matchAll(/<label\b[^>]*for=["']([^"']+)["'][^>]*>([\s\S]*?)<\/label>/gi)) labels.set(l[1], htmlText(l[2], 80).replace(/\*/g, "").trim());
    const fields: FormField[] = [];
    for (const f of inner.matchAll(/<(input|textarea|select)\b([^>]*)>/gi)) {
      const kind = f[1].toLowerCase();
      const selectBody = kind === "select" ? /^([\s\S]*?)<\/select>/i.exec(inner.slice((f.index ?? 0) + f[0].length))?.[1] ?? "" : "";
      const tag = `<${kind}${f[2]}>`;
      const type = attr(tag, "type").toLowerCase();
      if (kind === "input" && ["hidden", "submit", "button", "image", "reset", "file", "password", "search", "radio"].includes(type)) continue;
      const id = attr(tag, "id");
      const name = attr(tag, "name");
      if (/captcha|website|honeypot|^_|nonce|token/i.test(name)) continue;
      const label = (labels.get(id) || attr(tag, "placeholder") || attr(tag, "aria-label") || name.replace(/[_\-[\]]+/g, " ")).trim().slice(0, 60);
      if (!label) continue;
      const options =
        kind === "select" ? [...selectBody.matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi)].map((o) => htmlText(o[1], 60).trim()).filter((o) => o && !/^-+|wybierz/i.test(o)).slice(0, 15) : [];
      fields.push({ label, type: fieldType(tag, kind), options, required: /\srequired\b|aria-required=["']true/i.test(tag) });
    }
    // Tylko formularze zgłoszeń (z telefonem albo e-mailem). Wyszukiwarki ofert, sortowanie i kalkulatory pomijamy.
    const useful = fields.filter((f) => f.type !== "checkbox" && !/^(strona\s*www|www|url|galhp)/i.test(f.label));
    const contact = useful.some((f) => f.type === "tel" || f.type === "email" || /telefon|phone|e-?mail|tel\.?$|komórk/i.test(f.label));
    if (!contact || useful.length < 2) continue;
    if (/newsletter/i.test(useful.map((f) => f.label).join(" ")) && useful.length <= 2) continue;
    const button = htmlText(/<button\b[^>]*>([\s\S]*?)<\/button>/i.exec(inner)?.[1] ?? "", 40).trim() || attr(/<input[^>]+type=["']submit["'][^>]*>/i.exec(inner)?.[0] ?? "", "value") || "Wyślij";
    const before = html.slice(Math.max(0, (m.index ?? 0) - 1500), m.index);
    const heading = [...before.matchAll(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/gi)].pop();
    out.push({ url, title: (heading ? htmlText(heading[1], 80) : pageTitle).trim().slice(0, 80), button: button.slice(0, 40), fields: useful.slice(0, 15) });
  }
  return out;
}

/** Ten sam formularz bywa na każdej podstronie (stopka): zostawiamy jeden egzemplarz na zestaw pól. */
function uniqueForms(forms: FormInfo[]): FormInfo[] {
  const seen = new Map<string, FormInfo>();
  for (const f of forms) {
    const key = f.fields.map((x) => `${x.type}:${x.label.toLowerCase()}`).sort().join("|");
    if (!seen.has(key)) seen.set(key, f);
  }
  return [...seen.values()];
}

/** Zdjęcia, których parsePage nie widzi: <picture><source srcset> i tła w CSS (sekcje hero, kafelki). */
export function extraPhotos(html: string, pageUrl: string): string[] {
  const url = docBase(html, pageUrl);
  const out: string[] = [];
  const add = (raw: string) => {
    try {
      const u = new URL(decode(raw.trim()), url).toString();
      if (/\.(jpe?g|webp|avif|png)(\?|$)/i.test(u) && !/logo|icon|sprite|favicon|placeholder|pixel|flag|mapa\./i.test(u)) out.push(u);
    } catch {}
  };
  for (const m of html.matchAll(/<source\b[^>]*srcset=["']([^"']+)["']/gi)) add(m[1].split(",").pop()!.trim().split(/\s+/)[0]);
  for (const m of html.matchAll(/background(?:-image)?\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)) add(m[1]);
  return [...new Set(out)].slice(0, 20);
}

export async function crawlSite(startUrl: string, onProgress?: (done: number, total: number) => Promise<void> | void): Promise<SiteInventory> {
  // Część firm ma w rankingu adres bez www, a domena działa tylko z www (i odwrotnie).
  const alt = (() => {
    const u = new URL(startUrl);
    u.hostname = u.hostname.startsWith("www.") ? u.hostname.slice(4) : `www.${u.hostname}`;
    return u.toString();
  })();
  const home = await safeFetch(startUrl, { timeoutMs: 20_000 }).catch(() => safeFetch(alt, { timeoutMs: 20_000 }));
  const base = home.url;
  const host = hostKey(base);
  const origin = new URL(base).origin;
  const fromMap = await sitemapUrls(origin, host).catch(() => [] as string[]);

  const queue: string[] = [];
  let offersAhead = 0;
  const seen = new Set<string>([normalize(base)]);
  const push = (u: string) => {
    try {
      if (hostKey(u) !== host || SKIP.test(u)) return;
      const n = normalize(u);
      if (seen.has(n)) return;
      seen.add(n);
      // Podstrony ofert przed resztą, żeby limit podstron nie zjadł ich na stronicowanie i filtry.
      if (/ofert|offer|nieruchomos|mieszkani|dom|dzialk|lokal|wynajem|sprzedaz|hale|m2|pokoj/i.test(n) && looksLikeOfferUrl(n)) queue.splice(offersAhead++, 0, n);
      else queue.push(n);
    } catch {}
  };

  const pages: CrawledPage[] = [];
  const offers: OfferInfo[] = [];
  const forms: FormInfo[] = [];
  const photoCount = new Map<string, number>();
  let failed = 0;

  const take = (html: string, url: string, isHome: boolean) => {
    const p = parsePage(html, url);
    const all = links(html, docBase(html, url));
    const internal = internalLinks(all, url);
    for (const l of internal) push(l.href);
    const text = htmlText(html, 12000);
    const offerLinks = internal.filter((l) => /oferta|ofert|nieruchomos|mieszkan|dom-|dzialk|lokal|\/\d{3,}/i.test(l.href)).length;
    const kind = kindOf(url, p.title, text, isHome, offerLinks);
    const offer = !isHome ? offerFrom(html, url) : null;
    if (offer) offers.push(offer);
    pages.push({ url, title: p.title.slice(0, 160), kind: offer ? "oferta" : kind, text: text.slice(0, 1500) });
    forms.push(...formsFrom(html, url, p.h1[0] || p.title));
    if (!offer) for (const ph of [...p.photos, ...extraPhotos(html, url)]) photoCount.set(ph, (photoCount.get(ph) ?? 0) + 1);
  };

  take(home.body, base, true);
  // Mapa strony przed linkami: tak widzimy też podstrony, do których nie prowadzi menu.
  for (const u of fromMap) push(u);
  const total = () => Math.min(MAX_PAGES, pages.length + queue.length);

  while (queue.length && pages.length < MAX_PAGES) {
    const batch = queue.splice(0, Math.min(CONCURRENCY, MAX_PAGES - pages.length));
    offersAhead = Math.max(0, offersAhead - batch.length);
    const got = await Promise.all(
      batch.map((u) =>
        // Twardy limit na podstronę: zawieszone połączenie nie może zatrzymać całego przeglądania.
        Promise.race([safeFetch(u, { timeoutMs: 15_000, maxBytes: 1_500_000 }), new Promise<never>((_, rej) => setTimeout(() => rej(new Error("limit czasu")), 25_000))])
          .then((r) => (r.status < 400 && /html/i.test(r.contentType) ? r : null))
          .catch(() => null),
      ),
    );
    got.forEach((r) => (r && hostKey(r.url) === host ? take(r.body, r.url, false) : failed++));
    await onProgress?.(pages.length, total());
  }

  const offerPhotos = new Set(offers.flatMap((o) => o.photos));
  // Kolejność pierwszego pojawienia się; zdjęcia z prawie każdej podstrony (nagłówek, stopka) pomijamy, gdy stron jest sporo.
  const common = pages.length >= 6 ? pages.length * 0.6 : Infinity;
  const photos = [...photoCount.entries()]
    .filter(([u, n]) => !offerPhotos.has(u) && n <= common)
    .map(([u]) => u)
    .slice(0, 40);
  // Ta sama oferta bywa w kilku językach (cena i metraż te same): zostaje wersja polska.
  const polish = (o: OfferInfo) => /[ąćęłńóśźż]|wynaj|sprzeda|mieszka|dom|dział|lokal|pokoj/i.test(`${o.title} ${o.url}`);
  const byKey = new Map<string, OfferInfo>();
  for (const o of offers) {
    const k = `${o.price.replace(/\D/g, "")}|${o.area.replace(/[^\d,.]/g, "")}`;
    const prev = byKey.get(k);
    if (!prev || (!polish(prev) && polish(o))) byKey.set(k, o);
  }
  const uniqOffers = [...byKey.values()];
  return { crawledAt: Date.now(), pages, offers: uniqOffers.slice(0, 200), forms: uniqueForms(forms).slice(0, 10), photos, limitReached: queue.length > 0, failed };
}
