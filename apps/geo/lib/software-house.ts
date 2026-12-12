/**
 * Zakładka "Software house" w badaniu fraz (/admin/seo/software-house): frazy firmy robiącej aplikacje webowe, CRM-y,
 * oprogramowanie na zamówienie i strony (flyilo), konkurencja i wzrost miesiąc po miesiącu.
 * Dane: jednorazowe badanie robota (apps/worker/scripts/software_house.py, DataForSEO Labs i LiteScrape) zapisane
 * w lib/dane/software-house.json. Czyste funkcje, bez bazy.
 */
export type Month = { m: string; v: number };
export type ShKeyword = {
  keyword: string;
  group: string;
  volume: number;
  difficulty: number | null;
  cpc_usd: number | null;
  competition: string | null;
  intent: string | null;
  months: Month[];
  /** Ile bardzo podobnych fraz z tymi samymi liczbami sklejono w tę jedną. */
  variants?: number;
  /** Miesiące z jednorazowym skokiem w danych Google, wygładzone do mediany. */
  smoothed?: string[];
};
export type ShCompetitor = { domain: string; avg_position: number; keywords: number; etv: number; visibility: number };
export type ShSerp = { keyword: string; results: { pos: number; domain: string; title: string }[] };
export type ShData = {
  checked_at: string | null;
  source: string;
  cost_usd: number;
  groups: string[];
  keywords: ShKeyword[];
  competitors: ShCompetitor[];
  serp: ShSerp[];
  notes: string[];
  raw_count?: number;
};

export type TrendKind = "rosnie" | "spada" | "stabilnie" | "nowa";
export const TREND_LABEL: Record<TrendKind, string> = { rosnie: "rośnie", spada: "spada", stabilnie: "stabilnie", nowa: "nowa" };
export const TREND_TONE: Record<TrendKind, "good" | "bad" | "neutral" | "brand"> = { rosnie: "good", spada: "bad", stabilnie: "neutral", nowa: "brand" };
/** Próg zmiany rok do roku, od którego fraza "rośnie" albo "spada". */
const THRESHOLD = 0.15;

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/**
 * Zmiana w roku: średnia 3 ostatnich miesięcy wobec średniej 3 pierwszych (wygładza pojedyncze skoki).
 * null = za mało miesięcy. Gdy na początku było 0, a teraz są wyszukiwania: fraza "nowa".
 */
export function yearGrowth(values: number[]): { pct: number | null; kind: TrendKind } {
  if (values.length < 6) return { pct: null, kind: "stabilnie" };
  const start = avg(values.slice(0, 3));
  const end = avg(values.slice(-3));
  if (start === 0) return end > 0 ? { pct: null, kind: "nowa" } : { pct: null, kind: "stabilnie" };
  const pct = (end - start) / start;
  return { pct, kind: pct >= THRESHOLD ? "rosnie" : pct <= -THRESHOLD ? "spada" : "stabilnie" };
}

/** Zmiany miesiąc do miesiąca (pierwszy miesiąc bez porównania = null). */
export function monthChanges(values: number[]): (number | null)[] {
  return values.map((v, i) => (i === 0 || values[i - 1] === 0 ? null : (v - values[i - 1]) / values[i - 1]));
}

/** Wspólne miesiące badania (od najstarszego), z najdłuższej historii. */
export function monthAxis(data: ShData): string[] {
  const all = new Set<string>();
  for (const k of data.keywords) for (const m of k.months) all.add(m.m);
  return [...all].sort().slice(-12);
}

export function valuesOn(k: ShKeyword, axis: string[]): number[] {
  const by = new Map(k.months.map((m) => [m.m, m.v]));
  return axis.map((m) => by.get(m) ?? 0);
}

export type GroupRow = { group: string; phrases: number; volume: number; months: number[]; growth: ReturnType<typeof yearGrowth> };

/** Suma wyszukiwań grup miesiąc po miesiącu (cała branża = "Wszystkie"). */
export function groupTotals(data: ShData, axis: string[]): GroupRow[] {
  const groups = ["Wszystkie", ...data.groups];
  return groups.map((group) => {
    const rows = group === "Wszystkie" ? data.keywords : data.keywords.filter((k) => k.group === group);
    const months = axis.map((_, i) => rows.reduce((s, k) => s + valuesOn(k, axis)[i], 0));
    return { group, phrases: rows.length, volume: rows.reduce((s, k) => s + k.volume, 0), months, growth: yearGrowth(months) };
  });
}

/** Konkurencja z wyników Google (LiteScrape): ile razy domena jest w pierwszej dziesiątce i średnia pozycja. */
export function serpLeaders(serp: ShSerp[], limit = 20): { domain: string; count: number; avgPos: number; phrases: string[] }[] {
  const by = new Map<string, { count: number; pos: number; phrases: string[] }>();
  for (const s of serp) {
    const seen = new Set<string>();
    for (const r of s.results) {
      if (seen.has(r.domain)) continue;
      seen.add(r.domain);
      const e = by.get(r.domain) ?? { count: 0, pos: 0, phrases: [] };
      e.count += 1;
      e.pos += r.pos;
      e.phrases.push(s.keyword);
      by.set(r.domain, e);
    }
  }
  return [...by.entries()]
    .map(([domain, e]) => ({ domain, count: e.count, avgPos: e.pos / e.count, phrases: e.phrases }))
    .sort((a, b) => b.count - a.count || a.avgPos - b.avgPos)
    .slice(0, limit);
}

// ----------------------------------------------------------------- filtry z adresu

export const SORTS = { wyszukiwania: "najczęściej wpisywane", wzrost: "najszybciej rosnące", spadek: "najszybciej spadające" } as const;
export type Sort = keyof typeof SORTS;
export const TRENDS = { wszystkie: "wszystkie", rosnie: "rosnące", spada: "spadające", stabilnie: "stabilne", nowa: "nowe" } as const;
export type TrendFilter = keyof typeof TRENDS;
export const SH_PER_PAGE = 100;

export type ShFilters = { group: string; trend: TrendFilter; sort: Sort; search: string; page: number };
type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseShFilters(sp: Raw, groups: string[]): ShFilters {
  const group = first(sp.grupa);
  const trend = first(sp.trend);
  const sort = first(sp.sort);
  const page = Number(first(sp.strona));
  return {
    group: groups.includes(group) ? group : "Wszystkie",
    trend: Object.hasOwn(TRENDS, trend) ? (trend as TrendFilter) : "wszystkie",
    sort: Object.hasOwn(SORTS, sort) ? (sort as Sort) : "wyszukiwania",
    search: first(sp.szukaj).trim().slice(0, 80),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

export const SH_PATH = "/admin/seo/software-house";

export function shHref(f: ShFilters, over: Partial<ShFilters> = {}): string {
  const n = { ...f, ...over };
  const q = new URLSearchParams();
  if (n.group !== "Wszystkie") q.set("grupa", n.group);
  if (n.trend !== "wszystkie") q.set("trend", n.trend);
  if (n.sort !== "wyszukiwania") q.set("sort", n.sort);
  if (n.search) q.set("szukaj", n.search);
  if (n.page > 1) q.set("strona", String(n.page));
  const s = q.toString();
  return s ? `${SH_PATH}?${s}` : SH_PATH;
}

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");

export type ShRow = ShKeyword & { values: number[]; growth: ReturnType<typeof yearGrowth> };

export function filterKeywords(data: ShData, axis: string[], f: ShFilters): ShRow[] {
  const q = fold(f.search);
  const rows = data.keywords
    .filter((k) => f.group === "Wszystkie" || k.group === f.group)
    .filter((k) => !q || fold(k.keyword).includes(q))
    .map((k) => {
      const values = valuesOn(k, axis);
      return { ...k, values, growth: yearGrowth(values) };
    })
    .filter((r) => f.trend === "wszystkie" || r.growth.kind === f.trend);
  const g = (r: ShRow) => r.growth.pct ?? (r.growth.kind === "nowa" ? Infinity : 0);
  const sorters: Record<Sort, (a: ShRow, b: ShRow) => number> = {
    wyszukiwania: (a, b) => b.volume - a.volume,
    wzrost: (a, b) => g(b) - g(a) || b.volume - a.volume,
    spadek: (a, b) => g(a) - g(b) || b.volume - a.volume,
  };
  return rows.sort(sorters[f.sort]);
}

export function formatPct(p: number | null): string {
  if (p === null) return "-";
  const v = Math.round(p * 100);
  return `${v > 0 ? "+" : ""}${v}%`;
}

const MONTHS_PL = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
/** "2026-03" -> "mar 26". */
export function monthLabel(m: string): string {
  const [y, mm] = m.split("-");
  return `${MONTHS_PL[Number(mm) - 1] ?? mm} ${y.slice(2)}`;
}

/** Tło komórki mapy cieplej: zielone przy wzroście, czerwone przy spadku (siła do +-50%). */
export function heatStyle(change: number | null): { background?: string } {
  if (change === null || Math.abs(change) < 0.03) return {};
  const a = Math.min(Math.abs(change), 0.5) / 0.5;
  const alpha = (0.12 + a * 0.45).toFixed(2);
  return { background: change > 0 ? `rgba(22, 163, 74, ${alpha})` : `rgba(220, 38, 38, ${alpha})` };
}
