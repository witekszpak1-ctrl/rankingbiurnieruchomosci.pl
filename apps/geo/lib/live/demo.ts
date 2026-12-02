import { buildAudit, type AuditMeasurement, type AuditResult } from "../audit";
import { industryBySlug, libraryPrompts, LIVE_PLATFORMS } from "./prompts";

/**
 * PODGLĄD LOKALNY analizy na żywo, wyłącznie `next dev` bez bazy (brak GEO_DATABASE_URL): przebieg z odliczanym
 * czasem i PRZYKŁADOWYMI odpowiedziami, żeby obejrzeć ekran oczekiwania i raport bez płatnych zapytań.
 * Strona pokazuje go z paskiem "dane przykładowe". Na produkcji (NODE_ENV=production) nigdy się nie włącza.
 * Adres zawierający "bez-miasta" pokazuje krok wyboru miasta i branży.
 */

export function isLiveDemo(): boolean {
  return process.env.NODE_ENV === "development" && !process.env.GEO_DATABASE_URL;
}

type DemoRun = { startedAt: number; city: string | null; industry: string | null; result: AuditResult | null };
const g = globalThis as unknown as { __liveDemo?: Map<string, DemoRun> };
const runs = (g.__liveDemo ??= new Map());

const SITE_MS = 3000;
const ASK_MS = 15000;
const SCORE_MS = 1500;

function firmOf(domain: string): string {
  const label = domain.split(".")[0].replace(/-/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Przykładowe odpowiedzi: zmyślone firmy "Biuro Przykładowe", badana firma w części odpowiedzi. */
function demoResult(domain: string, city: string, industrySlug: string, finishedAt: Date): AuditResult {
  const industry = industryBySlug(industrySlug) ?? industryBySlug("nieruchomosci")!;
  const prompts = libraryPrompts(industry, city);
  const competitors = ["Biuro Przykładowe A", "Biuro Przykładowe B", "Biuro Przykładowe C", "Biuro Przykładowe D"];
  const sources = ["przykladowy-katalog.pl", "opinie-przyklad.pl", "rankingbiurnieruchomosci.pl", "forum-przyklad.pl"];
  const measurements: AuditMeasurement[] = [];
  let i = 0;
  for (const p of prompts) {
    for (const platform of LIVE_PLATFORMS) {
      i++;
      const ownIn = i % 3 === 0;
      const names = competitors.filter((_, k) => (i + k) % 4 !== 0);
      const mentions: AuditMeasurement["mentions"] = names.map((name, k) => ({ name, domain: null, brandId: null, brandName: null, position: k + 1, recommended: k === 0 }));
      if (ownIn) mentions.push({ name: firmOf(domain), domain, brandId: null, brandName: null, position: mentions.length + 1, recommended: i % 6 === 0 });
      measurements.push({
        id: `demo-${i}`,
        platform: platform.name,
        measuredAt: finishedAt,
        promptText: p.text,
        mentions,
        citations: platform.provider === "litescrape" && platform.name === "gemini" ? [] : sources.filter((_, k) => (i + k) % 3 !== 0).map((d) => ({ domain: d, isOwnPortal: d === "rankingbiurnieruchomosci.pl" })).concat(i % 5 === 0 ? [{ domain, isOwnPortal: false }] : []),
      });
    }
  }
  return buildAudit({ domain, firm: { brandId: "", name: firmOf(domain) }, city: { name: city, slug: "demo" }, profileUrl: null, measurements, topic: industry.topic });
}

export type DemoState = Record<string, unknown> & { status: string };

export function demoStart(domain: string): DemoState {
  if (!runs.has(domain)) {
    const ask = domain.includes("bez-miasta");
    runs.set(domain, { startedAt: Date.now(), city: ask ? null : "Kraków", industry: ask ? null : "nieruchomosci", result: null });
  }
  return demoState(domain);
}

export function demoChoose(domain: string, city: string, industry: string): DemoState {
  const r = runs.get(domain);
  if (r) {
    r.city = city;
    r.industry = industry;
    r.startedAt = Date.now() - SITE_MS;
  }
  return demoState(domain);
}

export function demoState(domain: string): DemoState {
  const r = runs.get(domain);
  if (!r) return { status: "none" };
  const t = Date.now() - r.startedAt;
  const firmName = firmOf(domain);
  const total = 4 * LIVE_PLATFORMS.length;
  if (t < SITE_MS) return { status: "running", stage: "strona", firmName: null, callsTotal: 0, callsDone: 0 };
  if (!r.city || !r.industry) return { status: "needs_input", stage: "wybor", firmName, detected: { city: null, industry: null } };
  if (t < SITE_MS + ASK_MS) {
    const done = Math.floor(((t - SITE_MS) / ASK_MS) * total);
    return { status: "running", stage: "pytania", firmName, city: r.city, industry: r.industry, callsTotal: total, callsDone: done };
  }
  if (t < SITE_MS + ASK_MS + SCORE_MS) return { status: "running", stage: "liczenie", firmName, city: r.city, industry: r.industry, callsTotal: total, callsDone: total };
  r.result ??= demoResult(domain, r.city, r.industry, new Date());
  return { status: "done", stage: "gotowe", firmName, city: r.city, industry: r.industry, callsTotal: total, callsDone: total };
}

export function demoDone(domain: string): { result: AuditResult; finishedAt: string } | null {
  const s = demoState(domain);
  const r = runs.get(domain);
  return s.status === "done" && r?.result ? { result: r.result, finishedAt: new Date(r.startedAt + SITE_MS + ASK_MS + SCORE_MS).toISOString() } : null;
}
