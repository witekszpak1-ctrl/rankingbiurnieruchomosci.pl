import { buildReport } from "./analiza/run";
import { siteVerdict } from "./analiza/findings";
import type { Report, SiteVerdict } from "./analiza/types";
import { loadBaza, patchProspects } from "./baza";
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
  /** Wygląd 1-5 z AI (gdy był klucz i zrzut). */
  design?: number | null;
};

/** manual: kolejkę włączył człowiek przyciskiem w panelu. Bez tego analiza nie rusza (decyzja Witka 7.12). */
type Queue = { active: boolean; manual?: boolean; startedAt: number; done: number; failed: number; stoppedAt: number | null };
const QID = "kolejka";
const CONCURRENCY = 4;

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
    design: r.design?.score ?? null,
  };
}

/** Mail firmy ze strony: najpierw w domenie firmy, potem inne; bez adresów plików, przykładów i serwisów zewnętrznych. */
export function pickEmail(emails: string[], host: string): string | null {
  const domain = host.toLowerCase().replace(/^www\./, "");
  const ok = emails
    .map((e) => e.trim().toLowerCase())
    .filter((e) => /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e))
    .filter((e) => !/\.(png|jpe?g|gif|webp|svg)$/.test(e) && !/(example|domain|sentry|wixpress|test)\./.test(e.split("@")[1]));
  return ok.find((e) => e.endsWith("@" + domain) || e.endsWith("." + domain)) ?? ok[0] ?? null;
}

export async function loadQueue(): Promise<Queue> {
  // Bez zapisanego stanu nic nie rusza: analiza tylko z przycisku w panelu.
  return (await db.get<Queue>("prospect", QID))?.data ?? { active: false, startedAt: 0, done: 0, failed: 0, stoppedAt: null };
}

async function saveQueue(q: Queue) {
  await db.put<Queue>("prospect", QID, null, q);
}

const g = globalThis as unknown as { __bazaBulk?: boolean };

export async function startBulk(): Promise<void> {
  const q = await loadQueue();
  if (!q.active || !q.manual) await saveQueue({ active: true, manual: true, startedAt: Date.now(), done: 0, failed: 0, stoppedAt: null });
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
      const q0 = await loadQueue();
      if (q0.active && !q0.manual) {
        // Kolejka włączona automatycznie (stara wersja) - wyłączamy, czeka na przycisk.
        await saveQueue({ ...q0, active: false, stoppedAt: Date.now() });
        return;
      }
      if (!q0.active) return;
      const taken = new Set<string>();
      const next = async () => {
        const items = (await loadBaza()).items;
        // Bez pomiaru szybkości (np. limit Google) analizę powtarzamy, raz na przebieg.
        const redo = (x: (typeof items)[number]) => !x.quick || (x.quick.mobile == null && x.quick.desktop == null && !x.quick.error);
        const open = (x: (typeof items)[number]) => !!x.url && !!x.host && redo(x) && x.status !== "pominieta" && !taken.has(x.brandId);
        // Najpierw firmy z mailem (tylko do nich wyślemy ofertę), potem reszta: przy analizie szukamy maila na ich stronie.
        const p = items.find((x) => open(x) && x.email) ?? items.find(open);
        if (p) taken.add(p.brandId);
        return p;
      };
      const worker = async () => {
        for (;;) {
          if (!(await loadQueue()).active) return;
          const p = await next();
          if (!p?.url || !p.host) return;
          let quick: QuickAnalysis;
          let found: string | null = null;
          try {
            const report = await buildReport(p.url, p.host, { google: false });
            quick = summarize(report);
            if (!p.email) found = pickEmail(report.page?.emails ?? [], p.host);
          } catch (err) {
            quick = { checkedAt: Date.now(), mobile: null, desktop: null, seo: null, a11y: null, lcpMs: null, https: null, viewport: null, verdict: null, bad: [], warn: 0, error: (err as Error).message.slice(0, 120) };
          }
          await patchProspects([p.brandId], (x) => {
            x.quick = quick;
            if (found && !x.email) {
              x.email = found;
              x.emailFrom = "strona";
            }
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
