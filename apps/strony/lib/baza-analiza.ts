import { findEmail } from "./znajdz-mail";
import { buildReport } from "./analiza/run";
import { siteVerdict } from "./analiza/findings";
import type { Report, SiteVerdict } from "./analiza/types";
import { loadBaza, patchProspects, type Prospect } from "./baza";
import { db } from "./db";

/**
 * Hurtowa analiza całej bazy rankingu (przycisk „Analizuj wszystkie”). Dla każdej strony liczymy pełny raport
 * (strona, podstrony, PageSpeed telefon i komputer, roboty AI, wiek strony), ale przy firmie zapisujemy tylko skrót,
 * żeby plik danych nie urósł do setek MB. Bez płatnych skraperów Google. Pełna analiza (z raportem) nadal z przycisku
 * „Analizuj zaznaczone”. Kolejka przeżywa restart: stan w rekordzie prospect/kolejka, wznawia ją wejście na /admin/baza.
 */

export type QuickAnalysis = {
  checkedAt: number;
  mobile: number | null;
  desktop: number | null;
  seo: number | null;
  a11y: number | null;
  lcpMs: number | null;
  https: boolean | null;
  viewport: boolean | null;
  verdict: SiteVerdict | null;
  /** Tytuły złych wyników („zle”), najważniejsze problemy. */
  bad: string[];
  warn: number;
  error: string | null;
};

type Queue = { active: boolean; startedAt: number; done: number; failed: number; stoppedAt: number | null };
const QID = "kolejka";
const CONCURRENCY = 8;

export function summarize(r: Report): QuickAnalysis {
  const m = r.speed.mobile;
  const d = r.speed.desktop;
  return {
    checkedAt: r.checkedAt,
    mobile: m?.performance ?? null,
    desktop: d?.performance ?? null,
    seo: m?.seo ?? d?.seo ?? null,
    a11y: m?.accessibility ?? null,
    lcpMs: m?.lcpMs ?? null,
    https: r.page ? r.page.https : null,
    viewport: r.page ? !!r.page.viewport : null,
    verdict: r.page ? siteVerdict(r) : null,
    bad: r.findings.filter((f) => f.level === "zle").map((f) => f.title).slice(0, 8),
    warn: r.findings.filter((f) => f.level === "uwaga").length,
    error: r.page ? null : (r.pageError ?? "Strona się nie otworzyła."),
  };
}

export async function loadQueue(): Promise<Queue> {
  // Bez zapisanego stanu analiza rusza sama (Witek 7.12: analizy mają być przy firmach bez klikania).
  return (await db.get<Queue>("prospect", QID))?.data ?? { active: true, startedAt: Date.now(), done: 0, failed: 0, stoppedAt: null };
}

async function saveQueue(q: Queue) {
  await db.put<Queue>("prospect", QID, null, q);
}

const g = globalThis as unknown as { __bazaBulk?: boolean };

/**
 * Firmy do analizy hurtowej (decyzja Witka 7.12.2026): tylko z adresem e-mail, bo bez maila nie wyślemy oferty.
 * Firmy bez maila wchodzą raz, żeby poszukać maila na ich stronie.
 */
export function wanted(p: Prospect): boolean {
  return Boolean(p.url && p.host && p.status !== "pominieta" && (p.email || !p.mailCheckedAt));
}

export async function startBulk(): Promise<void> {
  const q = await loadQueue();
  if (!q.active) await saveQueue({ active: true, startedAt: Date.now(), done: 0, failed: 0, stoppedAt: null });
  ensureBulkRunning();
}

export async function stopBulk(): Promise<void> {
  const q = await loadQueue();
  await saveQueue({ ...q, active: false, stoppedAt: Date.now() });
}

/** Uruchamia pracę kolejki w tym procesie, jeśli jest włączona i jeszcze nie chodzi (np. po restarcie serwera). */
export function ensureBulkRunning(): void {
  if (g.__bazaBulk) return;
  g.__bazaBulk = true;
  void (async () => {
    try {
      if (!(await loadQueue()).active) return;
      const taken = new Set<string>();
      const next = async () => {
        const items = (await loadBaza()).items;
        const p = items.find((x) => wanted(x) && !x.quick && !taken.has(x.brandId));
        if (p) taken.add(p.brandId);
        return p;
      };
      const worker = async () => {
        for (;;) {
          if (!(await loadQueue()).active) return;
          const p = await next();
          if (!p?.url || !p.host) return;
          // Bez maila nie wyślemy oferty: najpierw szukamy maila na stronie, a bez niego nie analizujemy.
          if (!p.email) {
            const email = await findEmail(p.url, p.host).catch(() => null);
            await patchProspects([p.brandId], (x) => {
              x.mailCheckedAt = Date.now();
              if (email && !x.email) {
                x.email = email;
                x.emailSource = "strona";
              }
            });
            if (!email) continue;
          }
          let quick: QuickAnalysis;
          try {
            quick = summarize(await buildReport(p.url, p.host, { google: false }));
          } catch (err) {
            quick = { checkedAt: Date.now(), mobile: null, desktop: null, seo: null, a11y: null, lcpMs: null, https: null, viewport: null, verdict: null, bad: [], warn: 0, error: (err as Error).message.slice(0, 120) };
          }
          await patchProspects([p.brandId], (x) => {
            x.quick = quick;
          });
          const q = await loadQueue();
          await saveQueue({ ...q, done: q.done + 1, failed: q.failed + (quick.error ? 1 : 0) });
        }
      };
      await Promise.all(Array.from({ length: CONCURRENCY }, worker));
      const q = await loadQueue();
      if (q.active) await saveQueue({ ...q, active: false, stoppedAt: Date.now() });
    } catch (err) {
      console.error(`[baza] analiza hurtowa: ${(err as Error).message}`);
    } finally {
      g.__bazaBulk = false;
    }
  })();
}
