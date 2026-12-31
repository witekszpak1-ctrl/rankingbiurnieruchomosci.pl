import { describe, expect, it } from "vitest";

import { BLOG_POSTS } from "@/lib/blog";
import { readPosts } from "@/lib/blog-content";
import { LIVE_BLOG_SLUGS } from "@/lib/blog-live";
import { parseInline, parseMarkdown, plainText } from "@/lib/blog-markdown";
import { PORTALS } from "@/lib/portal";

describe("czytnik wpisów", () => {
  it("składa odpowiedź, tabelę, wykres, ranking i pytania", () => {
    const blocks = parseMarkdown(
      "## Ile to kosztuje?\n\nZwykle **100 zł**.\n\n| A | B |\n|---|---|\n| x | 1 |\n\n[[ranking warszawa 5]]\n\n[[wykres Oceny | %]]\nKraków | 4,5\n[[/wykres]]\n\n## Najczęstsze pytania\n\n### Czy to działa?\nTak.\n\n### A to?\nTeż.",
    );
    expect(blocks.map((b) => b.type)).toEqual(["h2", "answer", "table", "ranking", "chart", "h2", "faq"]);
    expect(blocks.at(-1)).toEqual({ type: "faq", items: [{ q: "Czy to działa?", a: "Tak." }, { q: "A to?", a: "Też." }] });
    expect(blocks[4]).toMatchObject({ rows: [{ label: "Kraków", value: 4.5 }], unit: "%" });
  });

  it("czyta linki i pogrubienia, a niebezpieczne adresy zostawia jako tekst", () => {
    expect(parseInline("**a** i [b](/ranking)").map((x) => x.type)).toEqual(["strong", "text", "link"]);
    expect(parseInline("[x](javascript:alert)")).toHaveLength(1);
    expect(plainText("**a** [b](/c)")).toBe("a b");
  });
});

describe("wpisy w content/blog", () => {
  it("lista adresów artykułów na żywo zgadza się z lib/blog.ts", () => {
    expect([...LIVE_BLOG_SLUGS]).toEqual(BLOG_POSTS.map((p) => p.slug));
  });

  it.each(Object.keys(PORTALS))("%s: układ, linki, tabele i myślniki", (portal) => {
    const posts = readPosts(portal);
    expect(new Set(posts.map((p) => p.h1)).size).toBe(posts.length);
    for (const p of posts) {
      const at = `${portal}/${p.slug}`;
      expect(p.slug, at).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect((LIVE_BLOG_SLUGS as readonly string[]).includes(p.slug), at).toBe(false);
      expect(JSON.stringify(p), at).not.toMatch(/[\u2013\u2014]/);
      expect(p.title.length, `${at}: tytuł`).toBeLessThanOrEqual(65);
      expect(p.description.length, `${at}: opis`).toBeLessThanOrEqual(160);
      const blocks = parseMarkdown(p.body);
      expect(blocks[0].type, at).toBe("h2");
      expect(blocks[1].type, at).toBe("answer");
      expect(blocks.filter((b) => b.type === "table").length, `${at}: tabele`).toBeGreaterThanOrEqual(3);
      expect(blocks.some((b) => b.type === "faq"), `${at}: pytania`).toBe(true);
      const links = [...p.body.matchAll(/\]\((https:\/\/|\/)/g)].map((m) => m[1]);
      expect(links.filter((l) => l === "/").length, `${at}: linki wewnętrzne`).toBeLessThanOrEqual(3);
      expect(links.filter((l) => l !== "/").length, `${at}: linki zewnętrzne`).toBeLessThanOrEqual(2);
      if (portal === "estetyka") expect(p.body, at).not.toContain("[[ranking");
    }
  });
});
