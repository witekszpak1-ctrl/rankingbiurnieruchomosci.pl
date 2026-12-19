/**
 * Ruch portali ze „Statystyk stron” w CRM (witekcrm.com, /admin/stats): ten sam licznik, który Witek widzi w CRM
 * (ludzie ze skryptu na stronie, boty zgłaszane przez middleware portalu). AI Stats bierze go zamiast własnej tabeli
 * odwiedzin, gdy ustawiony jest CRM_STATS_TOKEN (ten sam co AISTATS_STATS_TOKEN w CRM). Bez tokenu albo przy błędzie
 * CRM zostają dane z tabeli odwiedzin (geo.v_*). CRM zwraca tylko zsumowane liczby, bez danych osobowych.
 */
import type { BotPageRow, PagesRow, TrafficPoint as TrafficRow } from "./master";

export type CrmTraffic = {
  traffic: TrafficRow[];
  referrers: { host: string; views: number; visitors: number }[];
  botPages: BotPageRow[];
  humanPages: PagesRow[];
  byDomain: { domain: string; humanViews: number; botViews: number }[];
};

type Env = Record<string, string | undefined>;

export function crmStatsConfig(env: Env = process.env): { base: string; token: string } | null {
  const token = env.CRM_STATS_TOKEN?.trim();
  if (!token) return null;
  const base = (env.CRM_STATS_URL?.trim() || "https://witekcrm.com").replace(/\/+$/, "");
  return { base, token };
}

/** Goła domena z rejestru portali (bez schematu, www i ścieżki) albo null. */
export function bareDomain(value: string | null | undefined): string | null {
  const d = (value ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) ? d : null;
}

export function crmTrafficUrl(base: string, domains: string[], days: number): string {
  const q = new URLSearchParams();
  for (const d of domains) q.append("domain", d);
  q.set("days", String(days));
  return `${base}/api/webhooks/aistats/ruch?${q.toString()}`;
}

function num(v: unknown): number {
  const x = Number(v ?? 0);
  return Number.isFinite(x) ? x : 0;
}

function arr(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Record<string, unknown>[]) : [];
}

/** Odpowiedź CRM sprowadzona do typów AI Stats; nieznane pola pomijamy. */
export function parseCrmTraffic(body: unknown): CrmTraffic {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  return {
    traffic: arr(b.traffic).map((r) => ({
      day: String(r.day ?? ""),
      isBot: Boolean(r.isBot),
      bot: r.isBot ? String(r.bot ?? "nieznany bot") : null,
      views: num(r.views),
      visitors: num(r.visitors),
    })).filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.day)),
    referrers: arr(b.referrers).map((r) => ({ host: String(r.host ?? "inne"), views: num(r.views), visitors: num(r.visitors) })),
    botPages: arr(b.botPages).map((r) => ({ bot: String(r.bot ?? "nieznany bot"), path: String(r.path ?? "/"), views7: num(r.views7), views30: num(r.views30) })),
    humanPages: arr(b.humanPages).map((r) => ({ path: String(r.path ?? "/"), views7: num(r.views7), views30: num(r.views30) })),
    byDomain: arr(b.byDomain).map((r) => ({ domain: String(r.domain ?? ""), humanViews: num(r.humanViews), botViews: num(r.botViews) })),
  };
}

const cache = new Map<string, { at: number; value: CrmTraffic }>();
const CACHE_MS = 60_000;

export async function fetchCrmTraffic(
  cfg: { base: string; token: string },
  domains: string[],
  days: number,
  fetchImpl: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<CrmTraffic> {
  const url = crmTrafficUrl(cfg.base, [...domains].sort(), days);
  const hit = cache.get(url);
  if (hit && now - hit.at < CACHE_MS) return hit.value;
  const res = await fetchImpl(url, { headers: { authorization: `Bearer ${cfg.token}` }, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`CRM ${res.status}`);
  const value = parseCrmTraffic(await res.json());
  cache.set(url, { at: now, value });
  return value;
}
