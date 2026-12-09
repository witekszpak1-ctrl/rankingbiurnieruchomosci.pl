import { pagespeedKey } from "../config";
import { loadSettings } from "../settings";
import type { SpeedResult, SpeedTip } from "./types";

/**
 * Pomiar Google PageSpeed Insights (bezpłatne API Google). Daje wyniki 0-100 (szybkość, SEO, dostępność, dobre praktyki),
 * czasy ładowania i zrzut ekranu strony z telefonu i komputera, więc nie potrzebujemy własnej przeglądarki do zrzutów.
 * Bez klucza PAGESPEED_API_KEY Google pozwala na mało zapytań dziennie, z kluczem limit jest duży i dalej bezpłatny.
 */

type LhAudit = {
  title?: string;
  score?: number | null;
  scoreDisplayMode?: string;
  numericValue?: number;
  metricSavings?: Record<string, number>;
  details?: { type?: string; data?: string; overallSavingsMs?: number; overallSavingsBytes?: number };
};

type Lh = {
  lighthouseResult?: {
    categories?: Record<string, { score?: number | null; auditRefs?: { id: string; group?: string; weight?: number }[] }>;
    audits?: Record<string, LhAudit>;
  };
  error?: { message?: string };
};

/**
 * Co najbardziej spowalnia stronę: audyty z kategorii szybkości, które Google uznał za słabe i przy których podaje
 * oszczędność czasu albo danych. Obsługuje stare "okazje" (opportunity) i nowsze "insights" z Lighthouse.
 */
export function speedTips(lh: Lh["lighthouseResult"], max = 6): SpeedTip[] {
  const audits = lh?.audits ?? {};
  const refs = lh?.categories?.performance?.auditRefs ?? Object.keys(audits).map((id) => ({ id }));
  const tips: (SpeedTip & { rank: number })[] = [];
  for (const ref of refs) {
    if ((ref as { group?: string }).group === "metrics") continue;
    const a = audits[ref.id];
    if (!a || a.score == null || a.score >= 0.9 || a.scoreDisplayMode === "informative" || a.scoreDisplayMode === "notApplicable") continue;
    const ms = a.details?.overallSavingsMs ?? Math.max(0, a.metricSavings?.LCP ?? 0, a.metricSavings?.FCP ?? 0, a.metricSavings?.TBT ?? 0);
    const bytes = a.details?.overallSavingsBytes ?? null;
    const cls = a.metricSavings?.CLS ?? 0;
    if (!(ms > 0) && !(bytes && bytes > 0) && !(cls > 0)) continue;
    const title = (a.title ?? ref.id)
      .replace(/`/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .trim();
    // Kolejność: oszczędność czasu, a dane przeliczamy jak 1 KB = 1 ms (tak mniej więcej ładuje się telefon na słabym zasięgu).
    tips.push({
      id: ref.id,
      title,
      savingsMs: ms > 0 ? Math.round(ms) : null,
      savingsBytes: bytes && bytes > 0 ? Math.round(bytes) : null,
      rank: ms + (bytes ?? 0) / 1000 + cls * 10_000,
    });
  }
  return tips
    .sort((x, y) => y.rank - x.rank)
    .slice(0, max)
    .map(({ rank: _rank, ...t }) => t);
}

/**
 * Wynik SEO z tych samych audytów Google, ale bez "is-crawlable" (blokada indeksowania). Podgląd naszej nowej strony
 * ma noindex, więc Google odejmuje za to punkty; po publikacji na domenie firmy blokady nie ma (Witek 9.12.2026).
 */
function seoBezBlokady(refs: { id: string; weight?: number }[] | undefined, au: Record<string, { score?: number | null }>): number | null {
  let w = 0;
  let sum = 0;
  for (const r of refs ?? []) {
    const sc = au[r.id]?.score;
    if (r.id === "is-crawlable" || !r.weight || typeof sc !== "number") continue;
    w += r.weight;
    sum += r.weight * sc;
  }
  return w ? Math.round((sum / w) * 100) : null;
}

const pct = (v: number | null | undefined) => (typeof v === "number" ? Math.round(v * 100) : null);
const num = (v: number | undefined) => (typeof v === "number" && Number.isFinite(v) ? v : null);

// Najwyżej 4 pomiary naraz w całym procesie (analiza hurtowa i pojedyncze analizy dzielą ten sam limit Google).
const SLOTS = 4;
const gs = globalThis as unknown as { __psiSlots?: { busy: number; wait: (() => void)[] } };
async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  const s = (gs.__psiSlots ??= { busy: 0, wait: [] });
  if (s.busy >= SLOTS) await new Promise<void>((r) => s.wait.push(r));
  else s.busy++;
  try {
    return await fn();
  } finally {
    const nextWaiter = s.wait.shift();
    if (nextWaiter) nextWaiter();
    else s.busy--;
  }
}

export async function pagespeed(url: string, strategy: "mobile" | "desktop"): Promise<SpeedResult> {
  const q = new URLSearchParams({ url, strategy, locale: "pl" });
  for (const c of ["PERFORMANCE", "SEO", "ACCESSIBILITY", "BEST_PRACTICES"]) q.append("category", c);
  await loadSettings();
  const key = pagespeedKey();
  if (key) q.set("key", key);
  // Google liczy limit zapytań na minutę: przy 429 czekamy i próbujemy ponownie, zamiast zapisać pustą analizę.
  let res!: Response;
  let data: Lh = {};
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 30_000 * attempt + Math.random() * 10_000));
    res = await withSlot(() => fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: AbortSignal.timeout(110_000) }));
    data = (await res.json().catch(() => ({}))) as Lh;
    if (res.status !== 429) break;
  }
  if (!res.ok || !data.lighthouseResult) {
    const msg = data.error?.message ?? `HTTP ${res.status}`;
    // Szczegóły techniczne tylko w logach serwera, klient widzi prosty komunikat.
    console.warn(`[pagespeed] ${strategy} ${url}: ${res.status} ${msg.slice(0, 300)}${res.status === 429 && !key ? " (brak PAGESPEED_API_KEY)" : ""}`);
    throw new Error(
      res.status === 429
        ? "Google chwilowo nie odpowiedział na pomiar szybkości. Zmierzymy ją jeszcze raz przy nowej stronie."
        : "Google nie zdołał zmierzyć tej strony (na przykład nie mógł jej otworzyć).",
    );
  }
  const cat = data.lighthouseResult.categories ?? {};
  const au = data.lighthouseResult.audits ?? {};
  const shot = au["final-screenshot"]?.details?.data;
  return {
    strategy,
    performance: pct(cat.performance?.score),
    seo: pct(cat.seo?.score),
    seoPub: seoBezBlokady(cat.seo?.auditRefs, au),
    accessibility: pct(cat.accessibility?.score),
    bestPractices: pct(cat["best-practices"]?.score),
    lcpMs: num(au["largest-contentful-paint"]?.numericValue),
    cls: num(au["cumulative-layout-shift"]?.numericValue),
    tbtMs: num(au["total-blocking-time"]?.numericValue),
    screenshot: typeof shot === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(shot) && shot.length < 600_000 ? shot : null,
    fcpMs: num(au["first-contentful-paint"]?.numericValue),
    opportunities: speedTips(data.lighthouseResult),
  };
}
