/**
 * Odczyt odpowiedzi asystentów AI i wykrywanie firm w treści: przeniesienie 1:1 logiki robota
 * (apps/worker/katalog_worker/geo_measure.py: parsery, extract_mentions, add_card_mentions), żeby analiza na żywo
 * liczyła wzmianki tak samo jak cotygodniowe pomiary biblioteki. Czyste funkcje, bez sieci i bazy.
 * Przy zmianie zasad w robocie trzeba zmienić też ten plik (testy: tests/live-text.test.ts).
 */

export type Citation = { url: string; domain: string; title: string | null };

export type Card = { name: string; domain: string | null; url: string | null };

export type Parsed = {
  answerText: string;
  citations: Citation[];
  highlighted: string[];
  model: string | null;
  costUsd: number | null;
  taskId: string | null;
  cards: Card[];
};

export function emptyParsed(): Parsed {
  return { answerText: "", citations: [], highlighted: [], model: null, costUsd: null, taskId: null, cards: [] };
}

type Json = unknown;
type Obj = Record<string, Json>;

function isObj(v: Json): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// ----------------------------------------------------------------------------- znaki i słowa

/** Mała litera bez ogonków, zawsze jeden znak (indeksy tekstu po złożeniu zgadzają się z oryginałem). */
export function foldChar(c: string): string {
  if (c === "ł" || c === "Ł") return "l";
  const lower = c.toLowerCase();
  if (lower.length !== 1) return c;
  const base = lower.normalize("NFKD").slice(0, 1);
  return /^[\x00-\x7f]$/.test(base) ? base : lower;
}

/** Składanie po jednostkach UTF-16, więc długość tekstu się nie zmienia (jak w robocie). */
export function fold(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) out += foldChar(text[i]);
  return out;
}

const isUpper = (c: string | undefined) => Boolean(c) && /\p{Lu}/u.test(c as string);
const isLower = (c: string | undefined) => Boolean(c) && /\p{Ll}/u.test(c as string);
const isDigit = (c: string | undefined) => Boolean(c) && /\p{Nd}/u.test(c as string);
const isAlpha = (c: string | undefined) => Boolean(c) && /\p{L}/u.test(c as string);

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function domainOf(url: string): string {
  try {
    const host = new URL(url.trim()).hostname.toLowerCase();
    return host.startsWith("www.") ? host.slice(4) : host;
  } catch {
    return "";
  }
}

// ----------------------------------------------------------------------------- zbieranie tekstu i źródeł

const TEXT_KEYS = new Set(["text", "snippet", "answer", "content", "markdown"]);
const LIST_KEYS = new Set(["list", "items"]);
const SKIP_TEXT_KEYS = new Set(["references", "reference", "sources", "source_links", "links", "web_results", "search_metadata", "search_parameters", "billed"]);
const HIGHLIGHT_RE = /\[Początek wyróżnienia\]([\s\S]*?)\[Koniec wyróżnienia\]/g;

function tableToMarkdown(table: Json): string[] {
  const lines: string[] = [];
  for (const row of Array.isArray(table) ? table : []) {
    const cells = Array.isArray(row) ? row : isObj(row) ? Object.values(row) : [];
    const strs = cells.map((c) => (typeof c === "string" ? c : c === null || c === undefined ? "" : JSON.stringify(c)));
    if (strs.length) lines.push("| " + strs.map((c) => c.trim()).join(" | ") + " |");
  }
  return lines;
}

/** Teksty z kluczy text/snippet/answer/content/markdown w kolejności występowania (pomija źródła). */
export function collectText(value: Json, out: string[] = [], depth = 0): string[] {
  if (depth > 12) return out;
  if (typeof value === "string") {
    if (depth === 0 && value.trim()) out.push(value);
  } else if (isObj(value)) {
    for (const [key, v] of Object.entries(value)) {
      const lk = key.toLowerCase();
      if (SKIP_TEXT_KEYS.has(lk)) continue;
      if (typeof v === "string") {
        if (TEXT_KEYS.has(lk) && v.trim()) out.push(v);
      } else if (lk === "table") {
        out.push(...tableToMarkdown(v));
      } else if (LIST_KEYS.has(lk) && Array.isArray(v) && v.some((x) => typeof x === "string")) {
        out.push(...v.filter((x): x is string => typeof x === "string" && Boolean(x.trim())).map((x) => "- " + x));
        collectText(v.filter((x) => typeof x !== "string"), out, depth + 1);
      } else {
        collectText(v, out, depth + 1);
      }
    }
  } else if (Array.isArray(value)) {
    for (const v of value) collectText(v, out, depth + 1);
  }
  return out;
}

function dedupe(texts: Iterable<string>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of texts) {
    const key = t.trim();
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  return out;
}

const GOOGLE_RE = /^(?:[a-z0-9-]+\.)*google\.[a-z.]+$/;

/** Słowniki z polem link/url (http) w kolejności występowania, bez powtórzeń adresów. */
export function collectCitations(value: Json, out: Citation[] = [], seen: Set<string> = new Set(), depth = 0): Citation[] {
  if (depth > 12) return out;
  if (isObj(value)) {
    const urlKey = ["link", "url"].find((k) => typeof value[k] === "string" && (value[k] as string).startsWith("http"));
    const url = urlKey ? (value[urlKey] as string) : null;
    if (url && !seen.has(url)) {
      const domain = domainOf(url);
      // Linki Google (wizytówki Map, adres wyszukiwania) to nie źródła odpowiedzi.
      if (domain && !GOOGLE_RE.test(domain)) {
        seen.add(url);
        const tk = ["title", "source", "name"].find((k) => typeof value[k] === "string" && (value[k] as string).trim());
        const title = tk ? (value[tk] as string).trim().slice(0, 300) : null;
        out.push({ url, domain, title });
      }
    }
    for (const [k, v] of Object.entries(value)) {
      if (k === "search_metadata" || k === "search_parameters") continue;
      if (typeof v === "object" && v !== null) collectCitations(v, out, seen, depth + 1);
    }
  } else if (Array.isArray(value)) {
    for (const v of value) collectCitations(v, out, seen, depth + 1);
  }
  return out;
}

function stripHighlights(text: string): [string, string[]] {
  const highlighted: string[] = [];
  for (const m of text.matchAll(HIGHLIGHT_RE)) {
    const name = m[1].replace(/\s+/g, " ").trim();
    if (name && !highlighted.includes(name)) highlighted.push(name);
  }
  const clean = text.replace(HIGHLIGHT_RE, (_all, inner: string) => inner).replaceAll("[Początek wyróżnienia]", "").replaceAll("[Koniec wyróżnienia]", "");
  return [clean.trim(), highlighted];
}

// ----------------------------------------------------------------------------- parsery dostawców

/** Gemini: klucz "text" (markdown, często z tabelą firm). Bez cytowań. */
export function parseGemini(data: Json): Parsed {
  const d = isObj(data) ? data : {};
  const text = typeof d.text === "string" ? d.text : dedupe(collectText(d)).join("\n");
  return { ...emptyParsed(), answerText: text.trim() };
}

/** Google AI Mode i Bing AI: text_blocks (treść) i references (źródła). */
export function parseAiMode(data: Json): Parsed {
  const d = isObj(data) ? data : {};
  const raw = dedupe(collectText(d.text_blocks)).join("\n\n");
  const refs = collectCitations(d.references);
  for (const c of collectCitations(d.text_blocks)) if (refs.every((r) => r.url !== c.url)) refs.push(c);
  const [text, highlighted] = stripHighlights(raw);
  return { ...emptyParsed(), answerText: text, citations: refs, highlighted };
}

/** Google AI Overview: ai_overview (może być pusty, gdy Google go nie pokazał) z markerami wyróżnień. */
export function parseAiOverview(data: Json): Parsed {
  const d = isObj(data) ? data : {};
  const block = d.ai_overview;
  if (!block) return emptyParsed();
  const [text, highlighted] = stripHighlights(dedupe(collectText(block)).join("\n\n"));
  return { ...emptyParsed(), answerText: text, citations: collectCitations(block), highlighted };
}

const CHATGPT_SOURCE_ITEMS = new Set(["chat_gpt_text", "chat_gpt_navigation_list", "chat_gpt_table"]);

/** ChatGPT (DataForSEO LLM Scraper): zadanie z result[] albo sam result[0]. */
export function parseChatgpt(data: Json): Parsed {
  const d = isObj(data) ? data : {};
  let result: Obj = d;
  if (Array.isArray(d.result)) result = isObj(d.result[0]) ? (d.result[0] as Obj) : {};
  const items = (Array.isArray(result.items) ? result.items : []).filter(isObj);
  let text = typeof result.markdown === "string" ? result.markdown : "";
  if (!text.trim()) text = dedupe(items.map((i) => i.markdown).filter((m): m is string => typeof m === "string")).join("\n\n");
  const citations = collectCitations(result.sources);
  for (const item of items) {
    if (CHATGPT_SOURCE_ITEMS.has(String(item.type))) {
      for (const c of collectCitations(item.sources)) if (citations.every((r) => r.url !== c.url)) citations.push(c);
    }
  }
  const highlighted: string[] = [];
  const add = (name: Json) => {
    if (typeof name !== "string") return;
    const clean = name.replace(/\s+/g, " ").trim();
    if (clean && !highlighted.includes(clean)) highlighted.push(clean.slice(0, 200));
  };
  for (const e of Array.isArray(result.brand_entities) ? result.brand_entities : []) if (isObj(e)) add(e.title);
  for (const item of items) {
    for (const e of Array.isArray(item.brand_entities) ? item.brand_entities : []) if (isObj(e)) add(e.title);
    if (item.type === "chat_gpt_local_businesses") for (const f of Array.isArray(item.items) ? item.items : []) if (isObj(f)) add(f.title);
  }
  const cost = "result" in d && typeof d.cost === "number" ? d.cost : null;
  return {
    answerText: text.trim(),
    citations,
    highlighted,
    model: typeof result.model === "string" ? result.model : null,
    costUsd: cost,
    taskId: typeof d.id === "string" ? d.id : null,
    cards: chatgptCards(items),
  };
}

function chatgptCards(items: Obj[]): Card[] {
  const blocks = items
    .filter((i) => i.type === "chat_gpt_local_businesses")
    .sort((a, b) => (Number(a.rank_absolute) || 0) - (Number(b.rank_absolute) || 0));
  const cards: Card[] = [];
  for (const block of blocks) {
    for (const card of Array.isArray(block.items) ? block.items : []) {
      const name = isObj(card) ? String(card.title ?? "").trim() : "";
      if (!name || !isObj(card)) continue;
      const url = typeof card.url === "string" ? card.url : null;
      const domain = url ? domainOf(url) : String(card.domain ?? "").toLowerCase().replace(/^www\./, "");
      cards.push({ name, domain: domain || null, url });
    }
  }
  return cards;
}

/** Claude (odpowiedź Messages API): tekst po ostatnim wyniku wyszukiwania i cytowane źródła. */
export function parseClaude(message: Json): Parsed {
  const m = isObj(message) ? message : {};
  const blocks = (Array.isArray(m.content) ? m.content : []).filter(isObj);
  let lastTool = -1;
  blocks.forEach((b, i) => {
    const t = String(b.type ?? "");
    if (t.endsWith("tool_result") || t === "server_tool_use") lastTool = i;
  });
  let texts = blocks.slice(lastTool + 1).filter((b) => b.type === "text");
  if (!texts.length) texts = blocks.filter((b) => b.type === "text");
  const answer = texts
    .map((b) => String(b.text ?? ""))
    .join("")
    .trim()
    .replace(/\n{3,}/g, "\n\n");
  const citations: Citation[] = [];
  const seen = new Set<string>();
  for (const b of blocks) {
    if (b.type !== "text") continue;
    for (const c of Array.isArray(b.citations) ? b.citations : []) {
      if (!isObj(c)) continue;
      const url = c.url;
      if (typeof url === "string" && url.startsWith("http") && !seen.has(url)) {
        const domain = domainOf(url);
        if (domain) {
          seen.add(url);
          const title = typeof c.title === "string" ? c.title.trim().slice(0, 300) : null;
          citations.push({ url, domain, title });
        }
      }
    }
  }
  return { ...emptyParsed(), answerText: answer, citations, model: typeof m.model === "string" ? m.model : null, taskId: typeof m.id === "string" ? m.id : null };
}

// ----------------------------------------------------------------------------- wzmianki o firmach

export type Mention = {
  position: number;
  name: string;
  brandId: string | null;
  matchMethod: "name_city" | "domain" | null;
  recommended: boolean;
  domain: string | null;
  snippet: string | null;
  cardPosition: number | null;
};

/** Firma znana z góry: (identyfikator, nazwa, domeny). */
export type KnownBrand = [id: string, name: string, domains: string[]];

const GENERIC = new Set(
  (
    "nieruchomosci nieruchomosc nieruchomosciami biuro biura biurze agencja agencje agencji posrednictwo posrednik posrednicy obrot obrotu " +
    "sp z o oo zoo spolka jawna komandytowa sc s c sa sk i oraz firma www pl com ltd the " +
    "rachunkowe rachunkowa rachunkowy rachunkowego ksiegowe ksiegowa ksiegowy ksiegowosc ksiegowosci kancelaria kancelarie uslugi serwis " +
    "warsztat warsztaty samochodowy samochodowe przeprowadzki przeprowadzka klinika kliniki gabinet lecznica weterynaryjna weterynaryjny " +
    "weterynarz weterynarze remonty remont remontowa remontowe budowlana budowlane budowa budowy instalacje instalacja fotowoltaika fotowoltaiczna " +
    "sprzedaz sprzedazy obsluga obslugi centrum mieszkanie mieszkania mieszkaniowe domy dom domow ranking rankingi najlepsze najlepszy najlepsza " +
    "doradztwo kredyty lokale grupa polska polskie polski online nowe"
  ).split(" "),
);
const BLOCK_CANDIDATES = new Set(
  "uwaga wazne podsumowanie cena ceny prowizja koszt koszty opinie ocena adres telefon strona www tak nie nazwa firma biuro uslugi zalety wady klinika warsztat serwis kancelaria opis zakres cennik godziny".split(" "),
);
const RECOMMEND_RE = /polecam|polecan|godn\w* polecenia|wyrozni|rekomend/;
const MIN_SIGNIFICANT = 4;

export const COMMON_SEED = new Set(
  (
    "lokalizacja lokalizacje premium lokalne lokalny lokalna miasto mapa marka forma dopasowane top regionalne dobre dobry dobra zarzadzanie " +
    "inwestycje inwestycja inwestor partner panorama broker lider estate agenci agent twoj twoje nad morzem oferta oferty rynek"
  ).split(" "),
);
const IMAGE_RE = /!\[(?:[^[\]]|\[[^\]]*\])*\]\([^)]*\)?/g;
const URLISH_RE = /https?:\/\/\S+|\b[\w.-]+\.(?:pl|com|eu|net|org|info)\b\S*/gi;
const BOLD_RE = /\*\*([\s\S]+?)\*\*/g;
const LINK_RE = /\[([^\]]+)\]\([^)]*\)/g;

/** Odpowiedź bez obrazków i z samymi napisami linków. */
export function visibleText(text: string): string {
  return (text || "").replace(IMAGE_RE, " ").replace(LINK_RE, "$1");
}

/** Słowa pisane małą literą w co najmniej `minTexts` odpowiedziach (adresy stron pominięte). */
export function lowercaseWords(texts: Iterable<string>, minTexts = 5): Set<string> {
  const counts = new Map<string, number>();
  for (const text of texts) {
    const clean = visibleText(text || "").replace(URLISH_RE, " ");
    const words = new Set<string>();
    for (const m of clean.matchAll(/\p{L}{3,}/gu)) if (isLower(m[0][0])) words.add(fold(m[0]));
    for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return new Set([...counts].filter(([, n]) => n >= minTexts).map(([w]) => w));
}

/** Słowa z nazw miejscowości ("Zielona Góra" -> zielona, gora). */
export function placeWords(names: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const n of names) for (const t of fold(n).split(/[^a-z0-9]+/)) if (t.length >= 3) out.add(t);
  return out;
}

export function significantTokens(name: string): string[] {
  return fold(name)
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !GENERIC.has(t));
}

function namePattern(name: string, original?: string): [RegExp, boolean] | null {
  const toks = significantTokens(name);
  if (!toks.length) return null;
  if (toks.join("").length >= MIN_SIGNIFICANT) {
    const body = toks.map(escapeRe).join("[^a-z0-9]+");
    return [new RegExp(`(?<![a-z0-9])${body}(?![a-z0-9])`, "g"), false];
  }
  // Skrót wielkimi literami (np. "ABC") tylko jako dokładny skrót w oryginalnym tekście.
  const raw = (original ?? name).split(/[^\p{L}\p{N}_]+/u).filter((t) => t && !GENERIC.has(fold(t)));
  if (raw.length === 1 && raw[0].length === 3 && /^\p{Lu}{3}$/u.test(raw[0])) {
    return [new RegExp(`(?<![A-Za-z0-9])${escapeRe(raw[0])}(?![A-Za-z0-9])`, "g"), true];
  }
  return null;
}

type Brand = { id: string; name: string; domains: string[]; pattern: RegExp | null; caseSensitive: boolean; capitalOnly: boolean };

export function geoStems(names: Iterable<string>): Set<string> {
  const stems = new Set<string>();
  for (const n of names) for (const t of fold(n).split(/[^a-z0-9]+/)) if (t.length >= 4) stems.add(t.slice(0, Math.max(4, t.length - 2)));
  return stems;
}

function isGeo(token: string, stems: Set<string>): boolean {
  for (const st of stems) if (token.startsWith(st)) return true;
  return false;
}

const LEGAL_SHORT = new Set(["sp", "z", "o", "oo", "zoo", "sc", "s", "c", "sa", "sk"]);

function fullPattern(name: string): RegExp | null {
  const toks = fold(name)
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !LEGAL_SHORT.has(t));
  if (toks.length < 2) return null;
  return new RegExp(`(?<![a-z0-9])${toks.map(escapeRe).join("[^a-z0-9]+")}(?![a-z0-9])`, "g");
}

function prepareBrands(known: KnownBrand[], stems: Set<string> = new Set(), common: Set<string> = new Set()): Brand[] {
  return known.map(([id, name, domains]) => {
    const doms = (domains ?? []).filter(Boolean).map((d) => d.toLowerCase().replace(/^www\./, ""));
    const sig = significantTokens(name);
    if (sig.length && sig.every((t) => common.has(t) || (stems.size > 0 && isGeo(t, stems)))) {
      return { id, name, domains: doms, pattern: fullPattern(name), caseSensitive: false, capitalOnly: true };
    }
    const pat = namePattern(name);
    return { id, name, domains: doms, pattern: pat ? pat[0] : null, caseSensitive: Boolean(pat?.[1]), capitalOnly: false };
  });
}

function spansOf(re: RegExp, source: string): [number, number][] {
  const out: [number, number][] = [];
  re.lastIndex = 0;
  for (const m of source.matchAll(re)) out.push([m.index ?? 0, (m.index ?? 0) + m[0].length]);
  return out;
}

function testRe(re: RegExp, s: string): boolean {
  re.lastIndex = 0;
  const ok = re.test(s);
  re.lastIndex = 0;
  return ok;
}

function brandSpans(brand: Brand, text: string, folded: string): [number, number][] {
  if (!brand.pattern) return [];
  let spans = spansOf(brand.pattern, brand.caseSensitive ? text : folded);
  if (brand.capitalOnly) spans = spans.filter(([a]) => isUpper(text[a]) || isDigit(text[a]));
  return spans;
}

function cleanCell(cell: string): string {
  return cell
    .replace(LINK_RE, "$1")
    .replaceAll("**", "")
    .replaceAll("__", "")
    .replaceAll("`", "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[\s*_:-]+|[\s*_:-]+$/g, "");
}

function tableFirstCells(text: string): string[] {
  const cells: string[] = [];
  for (const line of text.split("\n")) {
    const s = line.trim();
    if (!s.startsWith("|")) continue;
    const parts = s
      .replace(/^\|+|\|+$/g, "")
      .split("|")
      .map((p) => p.trim());
    if (parts.every((p) => /^:?-{2,}:?$/.test(p) || !p)) {
      if (cells.length) cells.pop(); // wiersz separatora: poprzedni wiersz był nagłówkiem
      continue;
    }
    if (parts.length) cells.push(cleanCell(parts[0]));
  }
  return cells;
}

const LEGAL_WORDS = new Set(["sp", "z", "oo", "zoo", "sc", "sa", "sk", "spk", "spj", "i"]);

function candidateOk(name: string): boolean {
  if (!(name.length >= 3 && name.length <= 80) || !(isUpper(name[0]) || isDigit(name[0]))) return false;
  if (/[%]|\bzł\b|\bpln\b/i.test(name) || /^[\d\s.,/-]+$/.test(name)) return false;
  const toks = fold(name);
  if (BLOCK_CANDIDATES.has(toks.replace(/^[ :.]+|[ :.]+$/g, "")) || !significantTokens(name).length) return false;
  if (name.endsWith(":") || /\bvs\.?\b|\?/i.test(name)) return false;
  const words = name.split(/[\s/&+,-]+/).filter(Boolean);
  if (words.length > 5) return false;
  return words.filter((w) => w.length >= 3).every((w) => !isAlpha(w[0]) || isUpper(w[0]) || LEGAL_WORDS.has(fold(w).replaceAll(".", "")));
}

/** Jak str.rfind(c, 0, start) w Pythonie: ostatnie wystąpienie przed indeksem start albo -1. */
function lastBefore(s: string, c: string, start: number): number {
  return start <= 0 ? -1 : s.lastIndexOf(c, start - 1);
}

function lineBounds(text: string, start: number, end: number): [number, number] {
  const a = lastBefore(text, "\n", start) + 1;
  const b = text.indexOf("\n", end);
  return [a, b < 0 ? text.length : b];
}

type Entry = { order: number; name: string; brandId: string | null; method: "name_city" | "domain" | null; rec: boolean; domain: string | null; spans: [number, number][] };

/**
 * Firmy wymienione w odpowiedzi, w kolejności pierwszego wystąpienia (jak extract_mentions w robocie).
 * known: opublikowane firmy miasta pytania (i badana firma). Kandydaci bez dopasowania (pierwsza kolumna tabeli,
 * pogrubienia, wyróżnienia) dostają brandId null. Cytowania z domeną znanej firmy tworzą albo uzupełniają wzmiankę.
 */
export function extractMentions(
  answerText: string,
  highlighted: string[],
  known: KnownBrand[],
  citations: Citation[] = [],
  places: Iterable<string> = [],
  common: Set<string> = new Set(),
): Mention[] {
  const text = (answerText || "").replace(IMAGE_RE, " ");
  const folded = fold(text);
  const brands = prepareBrands(known, geoStems(places), common);
  const hl = (highlighted || []).filter((h) => h && h.trim());
  const boldSpans: [number, number][] = [];
  for (const m of text.matchAll(BOLD_RE)) {
    const start = (m.index ?? 0) + 2;
    boldSpans.push([start, start + m[1].length]);
  }

  const entries = new Map<string, Entry>();
  const entry = (key: string, name: string, brandId: string | null, method: Entry["method"], order: number): Entry => {
    let e = entries.get(key);
    if (!e) {
      e = { order, name, brandId, method, rec: false, domain: null, spans: [] };
      entries.set(key, e);
    } else {
      e.order = Math.min(e.order, order);
    }
    return e;
  };

  const recommendedAt = (start: number, end: number): boolean => {
    const [a, b] = lineBounds(text, start, end);
    if (text.slice(a, b).trimStart().startsWith("|")) return true;
    if (boldSpans.some(([s, e]) => s <= start && end <= e)) return true;
    const from = Math.max(...[".", "!", "?", "\n"].map((c) => lastBefore(folded, c, start))) + 1;
    const ends = [".", "!", "?", "\n"].map((c) => folded.indexOf(c, end)).filter((i) => i >= 0);
    return RECOMMEND_RE.test(folded.slice(from, ends.length ? Math.min(...ends) : folded.length));
  };

  // 1. firmy znane z góry, znalezione po nazwie w tekście
  for (const brand of brands) {
    const spans = brandSpans(brand, text, folded);
    if (!spans.length) continue;
    const e = entry("b:" + brand.id, text.slice(spans[0][0], spans[0][1]), brand.id, "name_city", spans[0][0]);
    e.spans = e.spans.length ? e.spans : spans;
    e.rec = e.rec || spans.some(([s, t]) => recommendedAt(s, t));
    if (brand.pattern && hl.some((h) => testRe(brand.pattern as RegExp, brand.caseSensitive ? h : fold(h)))) e.rec = true;
  }

  // 2. kandydaci: pierwsza kolumna tabeli, pogrubienia, wyróżnienia
  const candidates: [string, string][] = [
    ...tableFirstCells(text).map((c): [string, string] => [c, "table"]),
    ...[...text.matchAll(BOLD_RE)].map((m): [string, string] => [cleanCell(m[1]), "bold"]),
    ...hl.map((h): [string, string] => [cleanCell(h), "highlight"]),
  ];
  const seenNames = new Set<string>();
  for (const [name, source] of candidates) {
    if (!candidateOk(name)) continue;
    const keyName = fold(name);
    if (seenNames.has(keyName)) continue;
    seenNames.add(keyName);
    const idx = folded.indexOf(keyName);
    const order = idx >= 0 ? idx : text.length + entries.size;
    const matched = brands.find((b) => b.pattern && testRe(b.pattern, b.caseSensitive ? name : keyName));
    let e: Entry;
    if (matched) {
      e = entry("b:" + matched.id, name, matched.id, "name_city", order);
      if (!e.spans.length) e.name = name;
    } else {
      e = entry("n:" + keyName, name, null, null, order);
      if (idx >= 0) e.spans = [[idx, idx + keyName.length]];
    }
    e.rec = e.rec || source === "table" || source === "bold" || source === "highlight";
  }

  // 3. cytowania z domeną znanej firmy
  const base = text.length + entries.size + 1;
  citations.forEach((cit, i) => {
    for (const brand of brands) {
      if (brand.domains.some((d) => cit.domain === d || cit.domain.endsWith("." + d))) {
        const e = entry("b:" + brand.id, brand.name, brand.id, "domain", base + i);
        e.method = "domain";
        e.domain = e.domain ?? cit.domain;
        break;
      }
    }
  });

  return [...entries.values()]
    .sort((a, b) => a.order - b.order)
    .map((e, i) => {
      let snippet: string | null = null;
      if (e.spans.length) {
        const [a, b] = lineBounds(text, e.spans[0][0], e.spans[0][1]);
        snippet =
          text
            .slice(a, b)
            .replace(/\s+/g, " ")
            .trim()
            .replace(/^[\s|]+|[\s|]+$/g, "")
            .slice(0, 300) || null;
      }
      return { position: i + 1, name: e.name.slice(0, 200), brandId: e.brandId, matchMethod: e.method, recommended: e.rec, domain: e.domain, snippet, cardPosition: null };
    });
}

/** Dopisuje firmy z wizytówek ChatGPT: wymienioną oznacza numerem wizytówki, nową dokłada na końcu. */
export function addCardMentions(mentions: Mention[], cards: Card[], known: KnownBrand[], places: Iterable<string> = [], common: Set<string> = new Set()): Mention[] {
  if (!cards.length) return mentions;
  const brands = prepareBrands(known, geoStems(places), common);
  const out = mentions.map((m) => ({ ...m }));
  cards.forEach((card, idx) => {
    const number = idx + 1;
    const { domain, name } = card;
    let brand = brands.find((b) => domain && b.domains.some((d) => domain === d || domain.endsWith("." + d))) ?? null;
    let method: Mention["matchMethod"] = brand ? "domain" : null;
    if (!brand) {
      brand = brands.find((b) => b.pattern && testRe(b.pattern, b.caseSensitive ? name : fold(name))) ?? null;
      method = brand ? "name_city" : null;
    }
    const same = out.find((m) => (brand && m.brandId === brand.id) || fold(m.name) === fold(name));
    if (same) {
      same.cardPosition = same.cardPosition ?? number;
      same.recommended = true;
      same.domain = same.domain ?? domain;
      return;
    }
    out.push({ position: out.length + 1, name: name.slice(0, 200), brandId: brand ? brand.id : null, matchMethod: method, recommended: true, domain: domain ? domain.slice(0, 253) : null, snippet: null, cardPosition: number });
  });
  return out;
}
