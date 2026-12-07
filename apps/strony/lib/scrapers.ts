import { dailyScraperLimit, liteScrapeKey, serperKey } from "./config";
import { db } from "./db";
import { loadSettings } from "./settings";

/**
 * Płatne skrapery do analizy strony: LiteScrape (https://litescrape.com, pierwszy wybór) i Serper (zapas).
 * - pobranie strony, która blokuje zwykłe pobieranie (tylko LiteScrape),
 * - wizytówka firmy w Mapach Google: ocena i liczba opinii (LiteScrape, potem Serper),
 * - czy Google pokazuje stronę (zapytanie site:domena; LiteScrape, potem Serper).
 *
 * Każde udane zapytanie liczymy (rekord "setting/skrapery"), a dzienny limit (STRONY_LIMIT_SKRAPERY) zatrzymuje
 * wydatki, bo analizę może zamówić każdy z landingu. Kluczy nie wypisujemy w logach ani w komunikatach błędów.
 * Kontrakt LiteScrape jak w apps/worker/katalog_worker/litescrape.py (sprawdzony na żywo 28.11.2026).
 */

const LS = "https://api.litescrape.com";
const SERPER = "https://google.serper.dev";
const REC = "skrapery";
export const COST_USD: Record<Provider, number> = { litescrape: 0.00015, serper: 0.001 };

export type Provider = "litescrape" | "serper";
export type CallKind = "fetch" | "maps" | "search";
type Usage = { days: Record<string, Record<string, number>> };

export class ScraperOff extends Error {}

const g = globalThis as unknown as { __stronyScraperOff?: Partial<Record<Provider, { until: number; why: string }>> };

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });

async function readUsage(): Promise<Usage> {
  const row = await db.get<Usage>("setting", REC).catch(() => null);
  return { days: row?.data?.days ?? {} };
}

async function count(p: Provider, kind: CallKind): Promise<void> {
  const u = await readUsage();
  const d = today();
  const day = (u.days[d] ??= {});
  day[`${p}:${kind}`] = (day[`${p}:${kind}`] ?? 0) + 1;
  // Trzymamy około 400 dni historii (podsumowanie miesiąca i roku w panelu).
  const keep = Object.keys(u.days).sort().slice(-400);
  await db.put("setting", REC, null, { days: Object.fromEntries(keep.map((k) => [k, u.days[k]])) } satisfies Usage);
}

const sum = (o: Record<string, number> | undefined, prefix = "") => Object.entries(o ?? {}).reduce((s, [k, v]) => (k.startsWith(prefix) ? s + v : s), 0);

/** Zużycie do panelu operatora: dziś, w tym miesiącu (z szacunkiem kosztu) i dzienny limit. */
export async function scraperUsage() {
  const u = await readUsage();
  const d = today();
  const month = d.slice(0, 7);
  const monthDays = Object.entries(u.days).filter(([k]) => k.startsWith(month));
  const per = (p: Provider) => monthDays.reduce((s, [, v]) => s + sum(v, `${p}:`), 0);
  const byKind: Record<string, number> = {};
  for (const [, v] of monthDays) for (const [k, n] of Object.entries(v)) byKind[k] = (byKind[k] ?? 0) + n;
  return {
    today: sum(u.days[d]),
    limit: dailyScraperLimit(),
    month: { litescrape: per("litescrape"), serper: per("serper"), byKind, usd: per("litescrape") * COST_USD.litescrape + per("serper") * COST_USD.serper },
    off: Object.entries(g.__stronyScraperOff ?? {})
      .filter(([, v]) => v && v.until > Date.now())
      .map(([p, v]) => ({ provider: p as Provider, why: v!.why })),
  };
}

async function canSpend(p: Provider): Promise<void> {
  const off = g.__stronyScraperOff?.[p];
  if (off && off.until > Date.now()) throw new ScraperOff(off.why);
  const u = await readUsage();
  if (sum(u.days[today()]) >= dailyScraperLimit()) throw new ScraperOff("dzienny limit zapytań");
}

/** Zły klucz albo brak salda: dostawca wyłączony na 15 minut, żeby nie zasypywać go zapytaniami. */
function switchOff(p: Provider, status: number) {
  const why = status === 402 ? "brak salda" : status === 403 ? "klucz wyłączony" : "klucz odrzucony";
  g.__stronyScraperOff = { ...(g.__stronyScraperOff ?? {}), [p]: { until: Date.now() + 15 * 60_000, why } };
}

async function lsCall(kind: CallKind, path: string, params: Record<string, string>, body?: object, timeoutMs = 70_000): Promise<Record<string, unknown>> {
  await loadSettings();
  const k = liteScrapeKey();
  if (!k) throw new ScraperOff("brak klucza LiteScrape");
  await canSpend("litescrape");
  const res = await fetch(`${LS}${path}?${new URLSearchParams(params)}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${k}`, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status === 200) {
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!data || typeof data !== "object") throw new Error(`LiteScrape ${kind}: odpowiedź nie jest JSON`);
    await count("litescrape", kind);
    return data;
  }
  await res.body?.cancel().catch(() => {});
  if (res.status === 401 || res.status === 402 || res.status === 403) switchOff("litescrape", res.status);
  throw new Error(`LiteScrape ${kind}: HTTP ${res.status}`);
}

async function serperCall(kind: CallKind, path: string, body: object): Promise<Record<string, unknown>> {
  await loadSettings();
  const k = serperKey();
  if (!k) throw new ScraperOff("brak klucza Serper");
  await canSpend("serper");
  const res = await fetch(`${SERPER}${path}`, {
    method: "POST",
    headers: { "X-API-KEY": k, "Content-Type": "application/json" },
    body: JSON.stringify({ gl: "pl", hl: "pl", ...body }),
    signal: AbortSignal.timeout(30_000),
  });
  if (res.status === 200) {
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!data || typeof data !== "object") throw new Error(`Serper ${kind}: odpowiedź nie jest JSON`);
    await count("serper", kind);
    return data;
  }
  await res.body?.cancel().catch(() => {});
  if (res.status === 401 || res.status === 402 || res.status === 403) switchOff("serper", res.status);
  throw new Error(`Serper ${kind}: HTTP ${res.status}`);
}

const arr = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object") : []);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(Number(v.replace(",", "."))) ? Number(v.replace(",", ".")) : null);

/** Domena z adresu albo z tekstu typu "www.firma.pl › kontakt". */
export function hostOf(v: string): string {
  const t = v.trim().split(/\s|›/)[0];
  try {
    return new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

const sameSite = (host: string, domain: string) => Boolean(host) && (host === domain || host.endsWith(`.${domain}`));

/* ------------------------------------------------------------------ pobranie strony */

/** Strona przez LiteScrape (inny adres IP, przeglądarka). Null, gdy nie ma klucza, limitu albo LiteScrape też nie dał rady. */
export async function fetchViaScraper(url: string, userAgent: string): Promise<{ html: string; finalUrl: string } | null> {
  try {
    const data = await lsCall("fetch", "/api/web/fetch", { timeout: "60" }, { url, respond_with: "html", assert_status_code: 200, user_agent: userAgent }, 80_000);
    const html = str(data.html);
    if (html.length < 50 || !html.includes("<")) return null;
    const meta = (data.metadata && typeof data.metadata === "object" ? data.metadata : {}) as Record<string, unknown>;
    const finalUrl = [meta.final_url, meta.url, data.url].map(str).find((v) => /^https?:\/\//.test(v)) ?? url;
    return { html, finalUrl };
  } catch (err) {
    if (!(err instanceof ScraperOff)) console.error(`[skrapery] pobranie strony: ${(err as Error).message}`);
    return null;
  }
}

/* ------------------------------------------------------------------ Google: czy pokazuje stronę */

export type IndexCheck = { indexed: boolean; pages: number; source: Provider };

/** Zapytanie site:domena w Google. pages = ile podstron tej domeny jest na pierwszej stronie wyników (do 10). */
export async function googleIndex(domain: string): Promise<IndexCheck | null> {
  const q = `site:${domain}`;
  try {
    const data = await lsCall("search", "/api/google/search", { q, gl: "pl", hl: "pl", num: "10", fast_mode: "true", resolve_all_links: "false", timeout: "60" });
    const pages = arr(data.organic_results).filter((r) => sameSite(hostOf(str(r.displayed_link) || str(r.link)), domain)).length;
    return { indexed: pages > 0, pages, source: "litescrape" };
  } catch (err) {
    if (!(err instanceof ScraperOff)) console.error(`[skrapery] Google (LiteScrape): ${(err as Error).message}`);
  }
  try {
    const data = await serperCall("search", "/search", { q, num: 10 });
    const pages = arr(data.organic).filter((r) => sameSite(hostOf(str(r.link)), domain)).length;
    return { indexed: pages > 0, pages, source: "serper" };
  } catch (err) {
    if (!(err instanceof ScraperOff)) console.error(`[skrapery] Google (Serper): ${(err as Error).message}`);
  }
  return null;
}

/* ------------------------------------------------------------------ Mapy Google: wizytówka firmy */

export type MapsPlace = { name: string; rating: number | null; reviews: number | null; address: string; url: string };
export type MapsCheck = { place: MapsPlace | null; query: string; source: Provider };

const digits = (v: string) => v.replace(/\D/g, "").replace(/^48(?=\d{9}$)/, "");

/**
 * Wizytówka w Mapach Google, która prowadzi do tej strony albo ma ten sam numer telefonu. Szukamy po telefonie
 * (najpewniejsze dopasowanie), bez telefonu po nazwie z tytułu strony. Obcej firmy nie przypisujemy.
 */
export async function googleMaps(domain: string, phone: string | null, name: string): Promise<MapsCheck | null> {
  const q = phone ? phone : name;
  if (!q.trim()) return null;
  const want = phone ? digits(phone) : "";
  const match = (website: string, tel: string) => sameSite(hostOf(website), domain) || (want.length >= 9 && digits(tel) === want);
  const mapsUrl = (cid: string, placeId: string, title: string) =>
    cid ? `https://maps.google.com/?cid=${cid}` : placeId ? `https://www.google.com/maps/place/?q=place_id:${placeId}` : `https://www.google.com/maps/search/${encodeURIComponent(title)}`;
  try {
    const data = await lsCall("maps", "/api/google/maps", { q, type: "search", gl: "pl", hl: "pl", timeout: "60" });
    const list = arr(data.local_results).length ? arr(data.local_results) : data.place_results && typeof data.place_results === "object" ? [data.place_results as Record<string, unknown>] : [];
    const hit = list.find((r) => match(str(r.website), str(r.phone)));
    return {
      query: q,
      source: "litescrape",
      place: hit
        ? { name: str(hit.title), rating: num(hit.rating), reviews: num(hit.reviews), address: str(hit.address), url: mapsUrl("", str(hit.place_id), str(hit.title)) }
        : null,
    };
  } catch (err) {
    if (!(err instanceof ScraperOff)) console.error(`[skrapery] Mapy (LiteScrape): ${(err as Error).message}`);
  }
  try {
    const data = await serperCall("maps", "/places", { q });
    const hit = arr(data.places).find((r) => match(str(r.website), str(r.phoneNumber)));
    return {
      query: q,
      source: "serper",
      place: hit
        ? { name: str(hit.title), rating: num(hit.rating), reviews: num(hit.ratingCount), address: str(hit.address), url: mapsUrl(str(hit.cid), str(hit.placeId), str(hit.title)) }
        : null,
    };
  } catch (err) {
    if (!(err instanceof ScraperOff)) console.error(`[skrapery] Mapy (Serper): ${(err as Error).message}`);
  }
  return null;
}

/** Saldo LiteScrape (bez kosztu). Null, gdy nie ma klucza albo usługa nie odpowiada. */
export async function liteScrapeBalance(): Promise<{ remaining: number | null } | null> {
  await loadSettings();
  const k = liteScrapeKey();
  if (!k) return null;
  try {
    const res = await fetch(`${LS}/api/keys/status`, { headers: { Authorization: `Bearer ${k}` }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { remaining: num(data.remaining_calls) };
  } catch {
    return null;
  }
}
