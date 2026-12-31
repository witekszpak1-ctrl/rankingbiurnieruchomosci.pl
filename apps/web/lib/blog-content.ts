/**
 * Wpisy bloga trzymane jako pliki: content/blog/<portal>/<slug>.md (nagłówek "klucz: wartość" między liniami ---, potem
 * treść w Markdownie, składnia w lib/blog-markdown.ts). Każdy portal widzi tylko swój katalog. Portal nieruchomości ma
 * oprócz nich osiem artykułów z liczbami liczonymi na żywo (BLOG_POSTS w lib/blog.ts, flaga blogLive).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { BLOG_POSTS, type BlogCategory, type BlogPost } from "./blog";
import { currentPortal } from "./portal";
import { seedOf } from "./pair-content";

export type ContentPost = BlogPost & { body: string };

const CATEGORIES: BlogCategory[] = ["Dane", "Porównania", "Poradnik"];
const REQUIRED = ["title", "h1", "description", "category", "keyword", "published"] as const;

/** Rozdziela nagłówek i treść pliku; błąd w nagłówku zatrzymuje budowanie, zamiast wypuścić niepełny wpis. */
export function parsePost(slug: string, raw: string): ContentPost {
  const m = raw.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`Wpis ${slug}: brak nagłówka między liniami ---`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  for (const key of REQUIRED) if (!meta[key]) throw new Error(`Wpis ${slug}: brak pola ${key}`);
  if (!CATEGORIES.includes(meta.category as BlogCategory)) throw new Error(`Wpis ${slug}: nieznana kategoria ${meta.category}`);
  return {
    slug,
    title: meta.title,
    h1: meta.h1,
    description: meta.description,
    category: meta.category as BlogCategory,
    keyword: meta.keyword,
    published: meta.published,
    modified: meta.modified ?? meta.published,
    body: m[2].trim(),
  };
}

export const contentDir = (portal: string) => join(process.cwd(), "content/blog", portal);

export function readPosts(portal: string): ContentPost[] {
  let files: string[];
  try {
    files = readdirSync(contentDir(portal)).filter((f) => f.endsWith(".md"));
  } catch {
    return [];
  }
  return files.sort().map((f) => parsePost(f.replace(/\.md$/, ""), readFileSync(join(contentDir(portal), f), "utf8")));
}

const cache = new Map<string, ContentPost[]>();

export function contentPosts(): ContentPost[] {
  const { slug, features } = currentPortal();
  if (!features.blog) return [];
  let posts = cache.get(slug);
  if (!posts) cache.set(slug, (posts = readPosts(slug)));
  return posts;
}

/** Wszystkie wpisy bieżącego portalu. */
export function allPosts(): BlogPost[] {
  return [...(currentPortal().features.blogLive ? BLOG_POSTS : []), ...contentPosts()];
}

export const findContentPost = (slug: string): ContentPost | null => contentPosts().find((p) => p.slug === slug) ?? null;

/** Inne artykuły do "Czytaj też": najpierw ta sama kategoria, zestaw zależny od adresu wpisu (każdy wpis dostaje linki). */
export function relatedPosts(slug: string, limit = 3): BlogPost[] {
  const posts = allPosts();
  const self = posts.find((p) => p.slug === slug);
  const others = posts.filter((p) => p.slug !== slug);
  const rotate = (list: BlogPost[]) => {
    const start = list.length ? seedOf(slug) % list.length : 0;
    return [...list.slice(start), ...list.slice(0, start)];
  };
  return [...rotate(others.filter((p) => p.category === self?.category)), ...rotate(others.filter((p) => p.category !== self?.category))].slice(0, limit);
}

/** Data ostatniej zmiany treści bloga (lista artykułów). */
export function blogModified(): string {
  return allPosts().reduce((acc, p) => (p.modified > acc ? p.modified : acc), "2026-11-21");
}
