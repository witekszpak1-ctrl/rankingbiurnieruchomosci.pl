import { promises as fs } from "node:fs";
import path from "node:path";
import { dataDir } from "./db";
import { pagespeed } from "./analiza/pagespeed";
import type { NewSpeed } from "./nowa-szybkosc";

/**
 * Pomiar Google PageSpeed naszych dem dla firm (public/demo/...), do kółek "Twoja nowa strona" w panelu Zamów
 * (Witek 9.12.2026: "daj że nasza strona to 100 wszędzie" - pokazujemy prawdziwy wynik pomiaru, nie wpisane 100).
 * Wyniki w /data/demo-szybkosc.json, mierzymy raz na 7 dni, błąd ponawiamy po 6 godzinach.
 */
const FILE = () => path.join(dataDir(), "demo-szybkosc.json");
const OK_MS = 7 * 24 * 3600_000;
const RETRY_MS = 6 * 3600_000;
const RUNNING_MS = 15 * 60_000;
export const DEMO_PATH = /^\/demo\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\.html$/;

async function load(): Promise<Record<string, NewSpeed>> {
  try {
    return JSON.parse(await fs.readFile(FILE(), "utf8")) as Record<string, NewSpeed>;
  } catch {
    return {};
  }
}

let queue: Promise<unknown> = Promise.resolve();
async function patch(p: string, fn: (n: NewSpeed | undefined) => NewSpeed): Promise<void> {
  // Zapis po kolei, żeby dwa pomiary naraz nie nadpisały sobie pliku.
  const run = queue.then(async () => {
    const all = await load();
    all[p] = fn(all[p]);
    await fs.mkdir(dataDir(), { recursive: true });
    await fs.writeFile(FILE() + ".tmp", JSON.stringify(all));
    await fs.rename(FILE() + ".tmp", FILE());
  });
  queue = run.catch(() => {});
  return run;
}

export async function demoSpeed(p: string): Promise<NewSpeed | null> {
  return DEMO_PATH.test(p) ? ((await load())[p] ?? null) : null;
}

export function demoNeedsMeasure(n: NewSpeed | null, now = Date.now()): boolean {
  if (!n) return true;
  if (!n.checkedAt) return now - n.startedAt > RUNNING_MS;
  return now - n.checkedAt > (n.error ? RETRY_MS : OK_MS);
}

/** Tylko istniejące pliki dema (bez dowolnych adresów z zapytania). */
export async function demoExists(p: string): Promise<boolean> {
  if (!DEMO_PATH.test(p)) return false;
  try {
    return (await fs.stat(path.join(process.cwd(), "public", p))).isFile();
  } catch {
    return false;
  }
}

const slim = (s: Awaited<ReturnType<typeof pagespeed>>, shot = false) => ({ ...s, screenshot: shot ? s.screenshot : null, opportunities: [] });

export async function measureDemo(p: string, origin: string): Promise<void> {
  await patch(p, (n) => ({ mobile: n?.mobile ?? null, desktop: n?.desktop ?? null, startedAt: Date.now(), checkedAt: null, error: null }));
  const url = origin + p;
  const [m, d] = await Promise.allSettled([pagespeed(url, "mobile"), pagespeed(url, "desktop")]);
  const err = [m, d].find((x) => x.status === "rejected") as PromiseRejectedResult | undefined;
  await patch(p, (n) => ({
    mobile: m.status === "fulfilled" ? slim(m.value) : (n?.mobile ?? null),
    desktop: d.status === "fulfilled" ? slim(d.value, true) : (n?.desktop ?? null),
    startedAt: n?.startedAt ?? Date.now(),
    checkedAt: Date.now(),
    error: err ? String((err.reason as Error)?.message ?? err.reason).slice(0, 300) : null,
  }));
}
