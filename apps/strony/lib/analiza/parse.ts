import type { AgeFacts, Heading, PageFacts } from "./types";

/**
 * Odczyt faktów z kodu strony prostymi wyrażeniami (bez dodatkowych bibliotek): tytuł, opisy, nagłówki,
 * telefony, maile, WhatsApp, formularze, zdjęcia, logo, dane strukturalne, kolory i czysty tekst.
 */

const ENT: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  oacute: "ó",
  Oacute: "Ó",
  ndash: "-",
  mdash: "-",
  hellip: "…",
  laquo: "«",
  raquo: "»",
  bdquo: "„",
  rdquo: "”",
};

export function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENT[e] ?? m;
  });
}

const clean = (s: string) =>
  decode(s.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

export function attr(tag: string, name: string): string {
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return m ? decode(m[2] ?? m[3] ?? m[4] ?? "").trim() : "";
}

function abs(href: string, base: string): string {
  try {
    const u = new URL(href, base);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : "";
  } catch {
    return "";
  }
}

const uniq = <T>(xs: T[]) => [...new Set(xs)];

export function htmlText(html: string, max = 8000): string {
  const body = (/<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html)
    .replace(/<(script|style|noscript|svg|template|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|section|article|h[1-6]|li|tr|header|footer|nav|ul|ol)>/gi, "\n");
  return decode(body.replace(/<[^>]+>/g, " "))
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .slice(0, max);
}

export type Link = { href: string; text: string };

export function links(html: string, base: string): Link[] {
  const out: Link[] = [];
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const raw = attr(`<a ${m[1]}>`, "href");
    if (!raw) continue;
    const href = /^(tel|mailto):/i.test(raw) ? raw : abs(raw, base);
    if (href) out.push({ href, text: clean(m[2]).slice(0, 120) });
    if (out.length > 600) break;
  }
  return out;
}

/** Nagłówki H1-H3 w kolejności, w jakiej stoją na stronie. Nagłówek z samym obrazkiem liczymy z tekstem z opisu (alt). */
export function headingOutline(html: string): { outline: Heading[]; empty: number } {
  const body = (/<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html).replace(/<(script|style|noscript|template)[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ");
  const outline: Heading[] = [];
  let empty = 0;
  for (const m of body.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi)) {
    const alt = [...m[2].matchAll(/<img\b[^>]*>/gi)]
      .map((t) => attr(t[0], "alt"))
      .filter(Boolean)
      .join(" ");
    const text = (clean(m[2]) || alt).slice(0, 140);
    if (!text) {
      empty++;
      continue;
    }
    if (outline.length < 40) outline.push({ level: Number(m[1]) as 1 | 2 | 3, text });
  }
  return { outline, empty };
}

/** Miejsca, w których nagłówki przeskakują poziom (np. po H1 od razu H3). Pierwszy nagłówek strony nie musi być H1. */
export function headingSkips(outline: Heading[]): { from: Heading; to: Heading }[] {
  const out: { from: Heading; to: Heading }[] = [];
  for (let i = 1; i < outline.length; i++) {
    if (outline[i].level > outline[i - 1].level + 1) out.push({ from: outline[i - 1], to: outline[i] });
  }
  return out;
}

const hostKey = (u: URL) => u.hostname.toLowerCase().replace(/^www\./, "");

/** Różne linki do innych miejsc tej samej strony (bez kotwic #, bez linku do samej siebie), w kolejności na stronie. */
export function internalLinks(all: Link[], finalUrl: string): Link[] {
  const root = new URL(finalUrl);
  const self = `${hostKey(root)}${root.pathname.replace(/\/$/, "")}${root.search}`;
  const seen = new Set<string>();
  const out: Link[] = [];
  for (const l of all) {
    let u: URL;
    try {
      u = new URL(l.href);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(u.protocol) || hostKey(u) !== hostKey(root)) continue;
    u.hash = "";
    const key = `${hostKey(u)}${u.pathname.replace(/\/$/, "")}${u.search}`;
    if (key === self || seen.has(key)) continue;
    seen.add(key);
    out.push({ href: u.toString(), text: l.text });
  }
  return out;
}

function phoneDisplay(digits: string): string {
  const d = digits.replace(/^00/, "+").replace(/[^\d+]/g, "");
  const local = d.replace(/^\+?48/, "");
  if (/^\d{9}$/.test(local)) return `+48 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  return d;
}

/** Kolor #rrggbb z zapisu hex (3 lub 6 znaków), null dla innych. */
function hex6(v: string): string | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim());
  if (!m) return null;
  const h =
    m[1].length === 3
      ? m[1]
          .split("")
          .map((c) => c + c)
          .join("")
      : m[1];
  return `#${h.toLowerCase()}`;
}

function hsl(hex: string): { s: number; l: number } {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const s = max === min ? 0 : l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
  return { s, l };
}

function close(a: string, b: string): boolean {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const d = Math.abs(((pa >> 16) & 255) - ((pb >> 16) & 255)) + Math.abs(((pa >> 8) & 255) - ((pb >> 8) & 255)) + Math.abs((pa & 255) - (pb & 255));
  return d < 60;
}

/** Najczęstsze wyraziste kolory (bez bieli, czerni i szarości), podobne odcienie liczone razem. */
export function brandColors(sources: string[], themeColor: string): string[] {
  const counts = new Map<string, number>();
  for (const src of sources) {
    for (const m of src.matchAll(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi)) {
      const c = hex6(m[0]);
      if (!c) continue;
      const { s, l } = hsl(c);
      if (s < 0.25 || l < 0.12 || l > 0.88) continue;
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
  }
  const tc = hex6(themeColor);
  if (tc) counts.set(tc, (counts.get(tc) ?? 0) + 50);
  const out: string[] = [];
  for (const [c] of [...counts.entries()].sort((a, b) => b[1] - a[1])) {
    if (out.some((o) => close(o, c))) continue;
    out.push(c);
    if (out.length >= 5) break;
  }
  return out;
}

function jsonLdTypes(html: string): string[] {
  const types: string[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== "object") return;
    const o = v as Record<string, unknown>;
    const t = o["@type"];
    if (typeof t === "string") types.push(t);
    else if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && types.push(x));
    if (o["@graph"]) walk(o["@graph"]);
  };
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      walk(JSON.parse(m[1].trim()));
    } catch {}
  }
  return uniq(types).slice(0, 20);
}

function generatorOf(html: string, metaGen: string): string {
  if (metaGen) return metaGen.split(/\s+/)[0];
  if (/wp-content|wp-includes/i.test(html)) return "WordPress";
  if (/static\.wixstatic\.com|wix\.com/i.test(html)) return "Wix";
  if (/squarespace/i.test(html)) return "Squarespace";
  if (/webflow/i.test(html)) return "Webflow";
  if (/cdn\.shopify\.com/i.test(html)) return "Shopify";
  return "";
}

/** Ślady wieku strony: rok przy © (najnowszy z zakresu, np. 2012-2019 daje 2019), jQuery i stare technologie. */
export function ageFacts(html: string, nowYear = new Date().getFullYear()): AgeFacts {
  const tail = htmlText(html.slice(-40000), 6000);
  let copyrightYear: number | null = null;
  for (const m of tail.matchAll(/(?:©|\(c\)|copyright|wszelkie prawa)[^0-9]{0,40}((?:19|20)\d{2})(?:\s*[-–—\/]\s*((?:19|20)\d{2}))?/gi)) {
    const y = Math.max(Number(m[1]), Number(m[2] ?? 0));
    if (y >= 1995 && y <= nowYear && (copyrightYear == null || y > copyrightYear)) copyrightYear = y;
  }
  if (/new Date\(\)\.getFullYear\(\)|<\?php echo date/i.test(html)) copyrightYear = null; // rok wstawiany automatycznie nic nie mówi
  const jq =
    /jquery(?:\.min)?\.js\?ver=(\d+\.\d+(?:\.\d+)?)/i.exec(html) ?? /jquery[-.]?(\d+\.\d+(?:\.\d+)?)(?:\.min)?\.js/i.exec(html) ?? /jquery\/(\d+\.\d+(?:\.\d+)?)\//i.exec(html);
  const oldTech: string[] = [];
  if (/<frameset\b|<frame\b/i.test(html)) oldTech.push("ramki (frameset)");
  if (/\.swf\b|application\/x-shockwave-flash/i.test(html)) oldTech.push("Flash");
  if (/<marquee\b/i.test(html)) oldTech.push("przewijany napis (marquee)");
  if ((html.match(/<font\b/gi) ?? []).length >= 3) oldTech.push("formatowanie znacznikami <font>");
  if (/<center\b/i.test(html)) oldTech.push("znacznik <center>");
  const tables = (html.match(/<table\b/gi) ?? []).length;
  if (tables >= 3 && (html.match(/<div\b/gi) ?? []).length < tables * 3) oldTech.push("układ strony na tabelach");
  if (/<!--\[if (?:lt |lte )?IE [5-8]/i.test(html)) oldTech.push("kod dla Internet Explorera");
  if (/\.(?:gif)["')\s]/i.test(html) && (html.match(/\.gif\b/gi) ?? []).length >= 8) oldTech.push("dużo obrazków GIF");
  return { copyrightYear, jquery: jq?.[1] ?? "", oldTech, template: crmTemplate(html), shopLeftovers: shopLeftovers(html) };
}

/** Szablony stron z programów do ofert dla biur nieruchomości (wszystkie biura z danym szablonem wyglądają podobnie). */
export function crmTemplate(html: string): string {
  if (/asaritemplate|asaricrm\.com|asari\.pro/i.test(html)) return "Asari";
  if (/galactica|virgo\.galactica/i.test(html)) return "Galactica";
  if (/esticrm|estiweb/i.test(html)) return "EstiCRM";
  if (/imo-?crm|imoti/i.test(html)) return "IMO";
  return "";
}

/** Koszyk i zamówienie (np. WooCommerce) na stronie biura, które nic nie sprzedaje online: zostawiony szablon sklepu. */
export function shopLeftovers(html: string): boolean {
  const cart = /href=["'][^"']*\/(koszyk|cart|zamowienie|checkout)\/?["']/i.test(html) || />\s*(Koszyk|Zamówienie)\s*</i.test(html);
  const products = (html.match(/class=["'][^"']*\bproduct\b/gi) ?? []).length;
  return cart && products < 3;
}

/** Adres, względem którego liczymy linki i zdjęcia: znacznik <base href> (np. "https://biuro.pl/" na podstronie /oferty/x.html) albo adres strony. */
export function docBase(html: string, url: string): string {
  const href = /<base\b[^>]*href=["']([^"']+)["']/i.exec(html.slice(0, 20000))?.[1];
  if (!href) return url;
  try {
    const b = new URL(href, url);
    return /^https?:$/.test(b.protocol) ? b.toString() : url;
  } catch {
    return url;
  }
}

export function parsePage(html: string, pageUrl: string, extraCss: string[] = []): Omit<PageFacts, "url" | "status" | "ms" | "bytes"> {
  const finalUrl = docBase(html, pageUrl);
  const head = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? html.slice(0, 20000);
  const metas: Record<string, string> = {};
  for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
    const key = (attr(m[0], "name") || attr(m[0], "property")).toLowerCase();
    if (key && !(key in metas)) metas[key] = attr(m[0], "content");
  }
  const linkTags = [...head.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const canonical = linkTags.find((t) => /rel\s*=\s*["']?canonical/i.test(t));
  const all = links(html, finalUrl);

  const phonesFromLinks = all.filter((l) => /^tel:/i.test(l.href)).map((l) => decodeURIComponent(l.href.slice(4)));
  const text = htmlText(html, 12000);
  const phonesFromText = [...text.matchAll(/(?:\+48[\s.-]?)?(?<!\d)(?:\d{3}[\s.-]?\d{3}[\s.-]?\d{3}|\(?\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2})(?!\d)/g)].map((m) => m[0]);
  const phones = uniq([...phonesFromLinks, ...phonesFromText].map(phoneDisplay).filter((p) => p.replace(/\D/g, "").length >= 9)).slice(0, 4);

  const emails = uniq(
    [...all.filter((l) => /^mailto:/i.test(l.href)).map((l) => decodeURIComponent(l.href.slice(7).split("?")[0])), ...(text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) ?? [])]
      .map((e) => e.trim().toLowerCase())
      .filter((e) => !/\.(png|jpe?g|webp|gif|svg)$/i.test(e)),
  ).slice(0, 4);

  const whatsapp = uniq(
    all
      .map((l) => /wa\.me\/(\d{8,15})|whatsapp\.com\/send\/?\?phone=(\d{8,15})/i.exec(l.href))
      .filter((m): m is RegExpExecArray => Boolean(m))
      .map((m) => m[1] ?? m[2]),
  ).slice(0, 2);

  const socials = uniq(
    all.map((l) => l.href).filter((h) => /^https?:\/\/(www\.)?(facebook|instagram|linkedin|youtube|tiktok|x|twitter)\.com\/[^/?#]/i.test(h) && !/sharer|share\?|intent\//i.test(h)),
  ).slice(0, 6);

  const imgTags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgSrc = (t: string) => {
    const s = attr(t, "src");
    const lazy = attr(t, "data-src") || attr(t, "data-lazy-src") || (attr(t, "srcset") || attr(t, "data-srcset")).split(",")[0]?.trim().split(/\s+/)[0] || "";
    return abs(s && !s.startsWith("data:") ? s : lazy, finalUrl);
  };
  const logoTag = imgTags.find((t) => /logo/i.test(`${attr(t, "class")} ${attr(t, "id")} ${attr(t, "alt")} ${attr(t, "src")}`));
  const icon = linkTags.find((t) => /rel\s*=\s*["'][^"']*apple-touch-icon/i.test(t)) ?? linkTags.find((t) => /rel\s*=\s*["'][^"']*\bicon\b/i.test(t));
  const logo = (logoTag && imgSrc(logoTag)) || (icon ? abs(attr(icon, "href"), finalUrl) : "");
  const photos = uniq(
    imgTags
      .filter((t) => !/logo|icon|sprite|avatar|flag|loader|placeholder|pixel/i.test(`${attr(t, "class")} ${attr(t, "src")} ${attr(t, "alt")}`))
      .map(imgSrc)
      .filter((u) => /\.(jpe?g|png|webp|avif)(\?|$)/i.test(u)),
  ).slice(0, 12);

  const { outline, empty } = headingOutline(html);
  const robots = `${metas["robots"] ?? ""} ${metas["googlebot"] ?? ""}`.toLowerCase();

  const inlineCss =
    [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n") + [...html.matchAll(/\sstyle\s*=\s*"([^"]*)"/gi)].map((m) => m[1]).join(";");
  const themeColor = metas["theme-color"] ?? "";

  return {
    finalUrl,
    https: finalUrl.startsWith("https://"),
    title: clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? "").slice(0, 200),
    description: (metas["description"] ?? metas["og:description"] ?? "").slice(0, 400),
    lang: attr(/<html\b[^>]*>/i.exec(html)?.[0] ?? "", "lang"),
    h1: [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)]
      .map((m) => clean(m[1]))
      .filter(Boolean)
      .slice(0, 5),
    h2: [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)]
      .map((m) => clean(m[1]))
      .filter(Boolean)
      .slice(0, 20),
    viewport: "viewport" in metas,
    canonical: canonical ? abs(attr(canonical, "href"), finalUrl) : "",
    ogImage: abs(metas["og:image"] ?? "", finalUrl),
    themeColor,
    logo,
    phones,
    emails,
    whatsapp,
    socials,
    forms: (html.match(/<form\b/gi) ?? []).length,
    images: imgTags.length,
    imagesNoAlt: imgTags.filter((t) => !/\salt\s*=/i.test(t)).length,
    photos,
    jsonLd: jsonLdTypes(html),
    generator: generatorOf(html, metas["generator"] ?? ""),
    colors: brandColors([inlineCss, ...extraCss], themeColor),
    text: text.slice(0, 8000),
    words: text.split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w)).length,
    outline,
    emptyHeadings: empty,
    noindex: /\bnoindex\b|\bnone\b/.test(robots),
    favicon: linkTags.some((t) => /rel\s*=\s*["']?[^"'>]*\bicon\b/i.test(t)),
    ogTitle: (metas["og:title"] ?? "").slice(0, 200),
    internalLinks: internalLinks(all, finalUrl).length,
    age: ageFacts(html),
  };
}

/** Arkusze CSS strony (tylko z tej samej domeny), żeby odczytać kolory marki. */
export function stylesheetUrls(html: string, finalUrl: string): string[] {
  const host = new URL(finalUrl).hostname.replace(/^www\./, "");
  return uniq(
    [...html.matchAll(/<link\b[^>]*>/gi)]
      .map((m) => m[0])
      .filter((t) => /rel\s*=\s*["']?stylesheet/i.test(t))
      .map((t) => abs(attr(t, "href"), finalUrl))
      .filter((u) => u && new URL(u).hostname.replace(/^www\./, "") === host),
  ).slice(0, 3);
}

/** Podstrony warte przeczytania (kontakt, o nas, oferta, usługi), z tej samej domeny. */
export function pickSubpages(all: Link[], finalUrl: string): string[] {
  const root = new URL(finalUrl);
  const host = root.hostname.replace(/^www\./, "");
  const want = /kontakt|contact|o-nas|o_nas|onas|about|o-firmie|firma|oferta|oferty|uslug|usług|services|zesp|team|cennik|wycena/i;
  const picked: string[] = [];
  for (const l of all) {
    let u: URL;
    try {
      u = new URL(l.href);
    } catch {
      continue;
    }
    if (u.hostname.replace(/^www\./, "") !== host || /\.(pdf|jpe?g|png|zip|docx?)$/i.test(u.pathname)) continue;
    u.hash = "";
    const key = u.toString();
    if (u.pathname === root.pathname || picked.includes(key)) continue;
    if (want.test(`${u.pathname} ${l.text}`)) picked.push(key);
    if (picked.length >= 4) break;
  }
  return picked;
}
