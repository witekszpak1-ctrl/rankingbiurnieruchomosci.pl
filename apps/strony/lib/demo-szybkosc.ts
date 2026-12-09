import { createHash } from "node:crypto";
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

export type DemoSpeed = NewSpeed & { hash?: string };

async function load(): Promise<Record<string, DemoSpeed>> {
  try {
    return JSON.parse(await fs.readFile(FILE(), "utf8")) as Record<string, DemoSpeed>;
  } catch {
    return {};
  }
}

let queue: Promise<unknown> = Promise.resolve();
async function patch(p: string, fn: (n: DemoSpeed | undefined) => DemoSpeed): Promise<void> {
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

export async function demoSpeed(p: string): Promise<DemoSpeed | null> {
  return DEMO_PATH.test(p) ? ((await load())[p] ?? null) : null;
}

/** hash: skrót treści pliku dema - demo zmienione po pomiarze mierzymy od razu jeszcze raz (czas pliku zmienia każde wdrożenie). */
export function demoNeedsMeasure(n: DemoSpeed | null, now = Date.now(), hash = ""): boolean {
  if (!n) return true;
  if (!n.checkedAt) return now - n.startedAt > RUNNING_MS;
  if (hash && n.hash !== hash) return true;
  return now - n.checkedAt > (n.error ? RETRY_MS : OK_MS);
}

/** Skrót treści pliku dema albo null, gdy takiego pliku nie ma (bez dowolnych adresów z zapytania). */
export async function demoHash(p: string): Promise<string | null> {
  if (!DEMO_PATH.test(p)) return null;
  try {
    return createHash("sha1").update(await fs.readFile(path.join(process.cwd(), "public", p))).digest("hex").slice(0, 16);
  } catch {
    return null;
  }
}

const slim = (s: Awaited<ReturnType<typeof pagespeed>>, shot = false) => ({ ...s, screenshot: shot ? s.screenshot : null, opportunities: [] });

export async function measureDemo(p: string, origin: string, hash = ""): Promise<void> {
  await patch(p, (n) => ({ mobile: n?.mobile ?? null, desktop: n?.desktop ?? null, startedAt: Date.now(), checkedAt: null, error: null, hash }));
  const url = origin + p;
  const [m, d] = await Promise.allSettled([pagespeed(url, "mobile"), pagespeed(url, "desktop")]);
  const err = [m, d].find((x) => x.status === "rejected") as PromiseRejectedResult | undefined;
  await patch(p, (n) => ({
    mobile: m.status === "fulfilled" ? slim(m.value) : (n?.mobile ?? null),
    desktop: d.status === "fulfilled" ? slim(d.value, true) : (n?.desktop ?? null),
    startedAt: n?.startedAt ?? Date.now(),
    checkedAt: Date.now(),
    error: err ? String((err.reason as Error)?.message ?? err.reason).slice(0, 300) : null,
    hash,
  }));
}
