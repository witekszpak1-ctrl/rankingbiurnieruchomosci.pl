import { INDUSTRIES, LOCATIVE } from "./prompts";
import { fold, significantTokens } from "./text";

/**
 * Rozpoznanie firmy ze strony głównej (HTML pobrany przez LiteScrape): nazwa, miasto i branża. Czyste funkcje.
 * Kolejność źródeł: dane strukturalne (JSON-LD), znaczniki meta, tytuł, a dla miasta jeszcze kod pocztowy
 * i najczęściej wymieniane miasto z naszej listy. Niczego nie zgadujemy: gdy brak pewnego miasta albo branży,
 * odwiedzający wybiera je sam.
 */

const MAX_HTML = 1_500_000;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "-", mdash: "-", oacute: "ó", Oacute: "Ó" };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code: string) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : all;
    }
    return ENTITIES[code] ?? all;
  });
}

function clean(s: string): string {
  return decodeEntities(s).replace(/\s+/g, " ").trim();
}

/** Widoczny tekst strony (bez skryptów, stylów i znaczników). */
export function htmlToText(html: string): string {
  return clean(
    html
      .slice(0, MAX_HTML)
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(?:br|\/p|\/div|\/li|\/h\d|\/tr)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  );
}

function metaContent(html: string, key: string): string | null {
  const re = new RegExp(`<meta\\b[^>]*(?:property|name)\\s*=\\s*["']${key}["'][^>]*>`, "i");
  const tag = re.exec(html)?.[0];
  const content = tag ? /content\s*=\s*(["'])([\s\S]*?)\1/i.exec(tag)?.[2] : null;
  return content ? clean(content) : null;
}

function titleOf(html: string): string | null {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? clean(m[1]) : null;
}

type Obj = Record<string, unknown>;

/** Wszystkie obiekty z bloków JSON-LD (także z @graph i tablic). Błędny JSON pomijamy. */
export function jsonLdObjects(html: string): Obj[] {
  const out: Obj[] = [];
  const walk = (v: unknown, depth: number) => {
    if (depth > 6 || out.length > 200) return;
    if (Array.isArray(v)) v.forEach((x) => walk(x, depth + 1));
    else if (v && typeof v === "object") {
      out.push(v as Obj);
      for (const x of Object.values(v as Obj)) if (x && typeof x === "object") walk(x, depth + 1);
    }
  };
  for (const m of html.slice(0, MAX_HTML).matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      walk(JSON.parse(m[1].trim()), 0);
    } catch {
      // nieczytelny blok: pomijamy
    }
  }
  return out;
}

const ORG_TYPES = /organization|localbusiness|realestateagent|accountingservice|homeandconstructionbusiness|generalcontractor|autorepair|veterinarycare|movingcompany|professionalservice|store|corporation/i;

function typeOf(o: Obj): string {
  const t = o["@type"];
  return Array.isArray(t) ? t.join(" ") : typeof t === "string" ? t : "";
}

const SEPARATORS = /\s+[|–—•·:»]\s+|\s+-\s+|\s*\|\s*/;

function plausibleName(s: string | null | undefined): string | null {
  if (!s) return null;
  const v = clean(s).replace(/^["'„”]+|["'„”]+$/g, "");
  if (v.length < 2 || v.length > 80) return null;
  if (/^(strona główna|home|homepage|start|witamy|welcome|index)$/i.test(v)) return null;
  return v;
}

/** Nazwa firmy: JSON-LD (organizacja), og:site_name, application-name, część tytułu z najmniejszą liczbą słów ogólnych. */
export function detectName(html: string, domain: string): { name: string; source: string } {
  for (const o of jsonLdObjects(html)) {
    if (ORG_TYPES.test(typeOf(o))) {
      const n = plausibleName(typeof o.name === "string" ? o.name : null);
      if (n) return { name: n, source: "dane strukturalne" };
    }
  }
  const site = plausibleName(metaContent(html, "og:site_name")) ?? plausibleName(metaContent(html, "application-name"));
  if (site) return { name: site, source: "og:site_name" };
  const title = titleOf(html);
  if (title) {
    const parts = title
      .split(SEPARATORS)
      .map((p) => plausibleName(p))
      .filter((p): p is string => Boolean(p));
    const label = domainLabel(domain);
    // Część z nazwą domeny ("Metrohouse" przy metrohouse.pl) wygrywa; inaczej najkrótsza część z istotnym słowem.
    const withLabel = label ? parts.find((p) => fold(p).replace(/[^a-z0-9]/g, "").includes(label.replace(/[^a-z0-9]/g, ""))) : undefined;
    if (withLabel) return { name: withLabel, source: "tytuł strony" };
    const branded = parts.filter((p) => significantTokens(p).length > 0 && p.split(/\s+/).length <= 6).sort((a, b) => a.length - b.length);
    if (branded[0]) return { name: branded[0], source: "tytuł strony" };
  }
  const label = domainLabel(domain);
  return { name: label ? label.charAt(0).toUpperCase() + label.slice(1) : domain, source: "adres strony" };
}

/** Główna część domeny ("biuro-kowalski" z biuro-kowalski.pl, "metrohouse" z metrohouse.com.pl). */
export function domainLabel(domain: string): string | null {
  const labels = domain.toLowerCase().split(".");
  const second = new Set(["com", "net", "org", "edu", "gov", "biz", "info", "waw", "krakow"]);
  let i = labels.length - 2;
  if (i > 0 && second.has(labels[i])) i--;
  return i >= 0 ? labels[i] : null;
}

// ----------------------------------------------------------------------------- miasto

export type CityGuess = { city: string; source: string } | null;

function matchCity(raw: string, cities: string[]): string | null {
  const f = fold(raw.trim());
  return cities.find((c) => fold(c) === f) ?? null;
}

/** Miejscowość z dużej litery (także dwuczłonowa, np. "Bielsko-Biała", "Zielona Góra"). */
const PLACE = "\\p{Lu}[\\p{Ll}]+(?:[ -]\\p{Lu}[\\p{Ll}]+){0,2}";

/** Słowa, które po kodzie pocztowym nie są już częścią nazwy miejscowości. */
const NOT_PLACE = new Set("tel telefon email mail kontakt polska poland nip regon krs godziny pon pn biuro adres www fax mobile zadzwon napisz otwarte infolinia".split(" "));

/**
 * Za kodem pocztowym bywa więcej słów z dużej litery ("Warszawa Telefon"). Najdłuższy początek, który jest miastem
 * z listy, a gdy żadnego nie ma, nazwa bez słów w rodzaju "Telefon" czy "Polska" (np. "Nowy Targ", "Kędzierzyn-Koźle").
 */
export function resolvePlace(raw: string, cities: string[]): string {
  const parts = raw.trim().split(/\s+/);
  for (let k = parts.length; k >= 1; k--) {
    const known = matchCity(parts.slice(0, k).join(" "), cities);
    if (known) return known;
  }
  const cut = parts.findIndex((w) => NOT_PLACE.has(fold(w)));
  return parts.slice(0, cut > 0 ? cut : cut === 0 ? 1 : parts.length).slice(0, 2).join(" ");
}

/**
 * Miasto firmy: adres z JSON-LD, kod pocztowy z miejscowością w treści, a na końcu miasto z naszej listy
 * wymieniane na stronie najczęściej (co najmniej 2 razy i wyraźnie częściej niż drugie).
 */
export function detectCity(html: string, cities: string[]): CityGuess {
  for (const o of jsonLdObjects(html)) {
    const addr = o.address;
    const list = Array.isArray(addr) ? addr : addr ? [addr] : [];
    for (const a of list) {
      if (a && typeof a === "object") {
        const loc = (a as Obj).addressLocality;
        if (typeof loc === "string" && loc.trim()) {
          const known = matchCity(loc, cities);
          const plain = clean(loc);
          if (known) return { city: known, source: "adres w danych strukturalnych" };
          if (new RegExp(`^${PLACE}$`, "u").test(plain)) return { city: plain, source: "adres w danych strukturalnych" };
        }
      }
    }
  }
  const text = htmlToText(html);
  const postal = new RegExp(`\\b\\d{2}-\\d{3}\\s+(${PLACE})`, "gu");
  const counts = new Map<string, number>();
  for (const m of text.matchAll(postal)) {
    const name = resolvePlace(m[1], cities);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  if (counts.size) {
    const [best] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    return { city: best[0], source: "kod pocztowy w adresie na stronie" };
  }
  // Najczęściej wymieniane miasto z listy (mianownik albo miejscownik "w Krakowie").
  const freq: [string, number][] = [];
  for (const c of cities) {
    const forms = [c, LOCATIVE[c]?.replace(/^we? /, "")].filter((x): x is string => Boolean(x));
    let n = 0;
    for (const f of forms) {
      const re = new RegExp(`(?<![\\p{L}])${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "gu");
      n += (text.match(re) ?? []).length;
    }
    if (n) freq.push([c, n]);
  }
  freq.sort((a, b) => b[1] - a[1]);
  if (freq[0] && freq[0][1] >= 2 && (!freq[1] || freq[0][1] >= freq[1][1] * 2)) return { city: freq[0][0], source: "miasto wymieniane na stronie" };
  return null;
}

// ----------------------------------------------------------------------------- branża

export type IndustryGuess = { slug: string; score: number } | null;

/**
 * Branża ze słów kluczowych pakietów branż. Tytuł, opis i nagłówki ważą 3 razy więcej niż treść.
 * Wynik tylko przy wyraźnej przewadze (co najmniej 3 punkty i 1,5 raza więcej niż druga branża).
 */
export function detectIndustry(html: string): IndustryGuess {
  const head = fold(
    [titleOf(html), metaContent(html, "description"), metaContent(html, "og:title"), ...[...html.matchAll(/<h[1-2][^>]*>([\s\S]*?)<\/h[1-2]>/gi)].map((m) => htmlToText(m[1]))]
      .filter(Boolean)
      .join(" \n "),
  );
  const body = fold(htmlToText(html)).slice(0, 60_000);
  const count = (hay: string, kw: string) => {
    let n = 0;
    let i = hay.indexOf(kw);
    while (i >= 0 && n < 50) {
      n++;
      i = hay.indexOf(kw, i + kw.length);
    }
    return n;
  };
  const scores = INDUSTRIES.map((ind) => {
    const kws = [...new Set(ind.keywords.map((k) => fold(k)))];
    const score = kws.reduce((s, k) => s + 3 * Math.min(count(head, k), 5) + Math.min(count(body, k), 20), 0);
    return { slug: ind.slug, score };
  }).sort((a, b) => b.score - a.score);
  const [first, second] = scores;
  if (!first || first.score < 3) return null;
  if (second && second.score > 0 && first.score < second.score * 1.5) return null;
  return first;
}
