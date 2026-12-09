import { headers } from "next/headers";
import { originFrom, siteUrl } from "./config";
import { pagespeed } from "./analiza/pagespeed";
import type { SpeedResult } from "./analiza/types";
import { patchAnalysis, type Analysis } from "./store";

/**
 * Pomiar Google PageSpeed NASZEJ nowej strony firmy (nie starej strony firmy), do porównania w raporcie
 * "Twoja obecna strona / Twoja nowa strona" (Witek 9.12.2026). Liczby tylko z prawdziwego pomiaru.
 * Mierzymy raz po zrobieniu strony (przy pierwszym otwarciu raportu), błąd ponawiamy najwcześniej po 6 godzinach.
 */
export type NewSpeed = { mobile: SpeedResult | null; desktop: SpeedResult | null; startedAt: number; checkedAt: number | null; error: string | null };

const RETRY_MS = 6 * 3600_000;
const RUNNING_MS = 15 * 60_000;

export function needsMeasure(a: Analysis, now = Date.now()): boolean {
  if (a.gen.status !== "gotowa" || !a.gen.slug) return false;
  const n = a.newSpeed;
  if (!n) return true;
  if (!n.checkedAt) return now - n.startedAt > RUNNING_MS;
  // Strona zrobiona od nowa po pomiarze: mierzymy jeszcze raz.
  if (a.gen.finishedAt && a.gen.finishedAt > n.checkedAt) return true;
  return !!n.error && now - n.checkedAt > RETRY_MS;
}

// Zrzut zostawiamy tylko z komputera (do porównania obok starej strony), reszta zbędna.
const slim = (s: SpeedResult | null, shot = false): SpeedResult | null => (s ? { ...s, screenshot: shot ? s.screenshot : null, opportunities: [] } : null);

export async function measureNewSite(id: string, origin: string): Promise<void> {
  const started = await patchAnalysis(id, (a) => {
    a.newSpeed = { mobile: null, desktop: null, startedAt: Date.now(), checkedAt: null, error: null };
  });
  if (!started?.gen.slug) return;
  const url = siteUrl(origin, started.gen.slug);
  const [m, d] = await Promise.allSettled([pagespeed(url, "mobile"), pagespeed(url, "desktop")]);
  const err = [m, d].find((x) => x.status === "rejected") as PromiseRejectedResult | undefined;
  await patchAnalysis(id, (a) => {
    a.newSpeed = {
      mobile: m.status === "fulfilled" ? slim(m.value) : (a.newSpeed?.mobile ?? null),
      desktop: d.status === "fulfilled" ? slim(d.value, true) : (a.newSpeed?.desktop ?? null),
      startedAt: a.newSpeed?.startedAt ?? Date.now(),
      checkedAt: Date.now(),
      error: err ? String((err.reason as Error)?.message ?? err.reason).slice(0, 300) : null,
    };
  });
}

/** Adres serwisu w komponencie strony (tam nie ma obiektu Request). */
export async function pageOrigin(): Promise<string> {
  return originFrom(new Request("http://localhost/", { headers: new Headers(await headers()) }));
}
