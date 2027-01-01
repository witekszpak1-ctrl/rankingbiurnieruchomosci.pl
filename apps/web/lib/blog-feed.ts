/**
 * Wpisy zarządzane w Content Studio (aistats.pl, osobna aplikacja). Portal po zmianie w panelu dostaje prośbę na /api/blog-odswiez, pobiera
 * swoją listę z FEED_URL i trzyma ją w settings (klucz blog_studio_<portal>), więc nie potrzebuje migracji i działa też wtedy, gdy panel śpi.
 * Bez zapisanej listy portal pokazuje wpisy z plików content/blog. Kształt danych: studio/lib/portal-feed.ts w repo panelu.
 */
import { cache } from "react";

import type { BlogCategory } from "./blog";
import { LIVE_BLOG_SLUGS } from "./blog-live";
import { query } from "./db";

export type FeedPost = {
  slug: string;
  title: string;
  h1: string;
  description: string;
  category: BlogCategory;
  keyword: string;
  published: string;
  modified: string;
  body: string;
  image?: string;
};
/** `known`: adresy, którymi zarządza panel, także szkice i usunięte wpisy. Ich wersji z pliku nie pokazujemy. */
export type BlogFeed = { posts: FeedPost[]; known: string[] };

export const feedKey = (portal: string) => `blog_studio_${portal}`;
export const feedUrl = (portal: string) => `${(process.env.BLOG_STUDIO_URL || "https://aistats.pl").replace(/\/+$/, "")}/api/studio-blog/${portal}`;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CATEGORIES: BlogCategory[] = ["Dane", "Porównania", "Poradnik"];

/** Sprawdza listę z panelu. Null = to nie jest lista wpisów (wtedy zostaje poprzednia); pojedynczy zły wpis odpada. */
export function cleanFeed(value: unknown): BlogFeed | null {
  const v = value as { posts?: unknown; known?: unknown } | null;
  if (!v || !Array.isArray(v.posts) || !Array.isArray(v.known)) return null;
  const seen = new Set<string>(LIVE_BLOG_SLUGS);
  const posts: FeedPost[] = [];
  for (const raw of v.posts as Record<string, unknown>[]) {
    const s = (k: string, max: number) => (typeof raw?.[k] === "string" ? (raw[k] as string).trim().slice(0, max) : "");
    const p: FeedPost = {
      slug: s("slug", 200),
      title: s("title", 300),
      h1: s("h1", 300),
      description: s("description", 600),
      category: CATEGORIES.find((c) => c === raw?.category) ?? "Poradnik",
      keyword: s("keyword", 200),
      published: s("published", 10),
      modified: s("modified", 10),
      body: s("body", 200_000),
    };
    if (!SLUG.test(p.slug) || seen.has(p.slug) || !p.h1 || !p.body || !DATE.test(p.published)) continue;
    seen.add(p.slug);
    if (!DATE.test(p.modified) || p.modified < p.published) p.modified = p.published;
    p.title ||= p.h1;
    const image = s("cover", 1000);
    if (/^https:\/\/[^\s"'<>]+$/.test(image)) p.image = image;
    posts.push(p);
  }
  return { posts, known: (v.known as unknown[]).filter((x): x is string => typeof x === "string" && SLUG.test(x)) };
}

/** Lista zapisana w bazie; null, gdy panel jeszcze jej nie przysłał albo nie ma bazy (budowanie). */
export const loadFeed = cache(async (portal: string): Promise<BlogFeed | null> => {
  const rows = await query<{ value: unknown }>("select value from settings where key = $1", [feedKey(portal)]).catch(() => []);
  return rows[0] ? cleanFeed(rows[0].value) : null;
});

export async function saveFeed(portal: string, feed: BlogFeed): Promise<void> {
  // Zapisujemy w kształcie z panelu (cover), żeby odczyt przechodził przez to samo sprawdzenie.
  const value = { known: feed.known, posts: feed.posts.map(({ image, ...p }) => ({ ...p, ...(image ? { cover: image } : {}) })) };
  await query(
    `insert into settings (key, value, updated_at) values ($1, $2, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [feedKey(portal), JSON.stringify(value)],
  );
}
