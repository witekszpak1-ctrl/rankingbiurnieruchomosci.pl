import { createHash } from "node:crypto";

import { revalidatePath } from "next/cache";

import { cleanFeed, feedUrl, saveFeed } from "@/lib/blog-feed";
import { currentPortal } from "@/lib/portal";

export const dynamic = "force-dynamic";

/**
 * Prośba z Content Studio (aistats.pl): „pobierz świeżą listę wpisów”. Nie niesie żadnej treści ani hasła, bo portal i tak czyta tylko
 * ze stałego adresu panelu. Dlatego wystarczy ograniczenie liczby pobrań: najwyżej jedno na 3 sekundy, kolejne prośby czekają na następne.
 */
const GAP = 3000;
const g = globalThis as unknown as { __blogPull?: { at: number; hash: string; running: Promise<Result> | null; next: Promise<Result> | null } };
type Result = { ok: boolean; changed?: boolean; posts?: number };

async function pull(): Promise<Result> {
  const s = g.__blogPull!;
  s.at = Date.now();
  const portal = currentPortal();
  const res = await fetch(feedUrl(portal.slug), { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`panel: HTTP ${res.status}`);
  const raw = (await res.json()) as { portal?: string };
  const feed = raw?.portal === portal.slug ? cleanFeed(raw) : null;
  if (!feed) throw new Error("panel: to nie jest lista wpisów tego portalu");
  const hash = createHash("sha256").update(JSON.stringify(feed)).digest("hex");
  // Pierwsza prośba po starcie zawsze odświeża strony: zbudowane przy wdrożeniu mogły nie widzieć bazy.
  if (hash === s.hash) return { ok: true, changed: false, posts: feed.posts.length };
  await saveFeed(portal.slug, feed);
  s.hash = hash;
  for (const p of ["/", "/blog", "/sitemap.xml"]) revalidatePath(p);
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/blog/okladka/[file]", "page");
  revalidatePath("/sitemaps/[file]", "page");
  revalidatePath("/[city]", "page");
  revalidatePath("/[city]/[firm]", "page");
  return { ok: true, changed: true, posts: feed.posts.length };
}

function run(): Promise<Result> {
  const s = (g.__blogPull ??= { at: 0, hash: "", running: null, next: null });
  const start = () => {
    s.running = pull()
      .catch((e: Error): Result => {
        console.error(`[blog] nie odświeżono wpisów: ${e.message}`);
        return { ok: false };
      })
      .finally(() => (s.running = null));
    return s.running;
  };
  const wait = s.at + GAP - Date.now();
  if (!s.running && wait <= 0) return start();
  // Zmiana zapisana w trakcie pobierania nie może przepaść: wszystkie takie prośby łączą się w jedno następne pobranie.
  s.next ??= Promise.resolve(s.running)
    .then(() => new Promise((r) => setTimeout(r, Math.max(0, s.at + GAP - Date.now()))))
    .then(() => {
      s.next = null;
      return start();
    });
  return s.next;
}

export async function POST(): Promise<Response> {
  if (!currentPortal().features.blog) return Response.json({ ok: false }, { status: 404 });
  const r = await run();
  return Response.json(r, { status: r.ok ? 200 : 502, headers: { "Cache-Control": "no-store" } });
}
