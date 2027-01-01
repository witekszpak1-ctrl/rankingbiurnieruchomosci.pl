import { describe, expect, it } from "vitest";

import { cleanFeed } from "@/lib/blog-feed";
import { LIVE_BLOG_SLUGS } from "@/lib/blog-live";
import { parseMarkdown } from "@/lib/blog-markdown";

const post = { slug: "ile-kosztuje-remont", title: "T", h1: "H", description: "O", category: "Poradnik", keyword: "remont", published: "2027-01-02", modified: "2027-01-01", body: "## A\n\nB" };

describe("wpisy z Content Studio", () => {
  it("odrzuca odpowiedź, która nie jest listą, a zły wpis pomija", () => {
    expect(cleanFeed(null)).toBeNull();
    expect(cleanFeed({ error: "nie ma" })).toBeNull();
    const f = cleanFeed({ known: ["ile-kosztuje-remont", "../x"], posts: [post, post, { ...post, slug: "Zły Adres" }, { ...post, slug: "bez-tresci", body: "" }, { ...post, slug: LIVE_BLOG_SLUGS[0] }] });
    expect(f?.posts.map((p) => p.slug)).toEqual(["ile-kosztuje-remont"]);
    expect(f?.posts[0].modified).toBe("2027-01-02");
    expect(f?.known).toEqual(["ile-kosztuje-remont"]);
  });

  it("okładka tylko po https", () => {
    const img = (cover: string) => cleanFeed({ known: [], posts: [{ ...post, cover }] })?.posts[0].image;
    expect(img("https://aistats.pl/api/studio-obrazy/a.webp")).toBe("https://aistats.pl/api/studio-obrazy/a.webp");
    expect(img("javascript:alert(1)")).toBeUndefined();
  });

  it("pomyłka człowieka w edytorze nie wywraca strony", () => {
    const blocks = parseMarkdown('## A\n\n[[coś]]\n\n[[wykres Bez końca | zł]]\n\n[[wykres Ceny | zł]]\nA | 10\nB | dużo\n[[/wykres]]\n\n![Kuchnia](https://a.pl/x.webp "Po remoncie")\n\n| sama | linia |\n\n## Najczęstsze pytania\n\n### Ile?\n\n- lista', { lenient: true });
    expect(blocks.map((b) => b.type)).toEqual(["h2", "answer", "p", "chart", "image", "p", "h2", "h3", "list"]);
    expect(blocks[3]).toMatchObject({ rows: [{ label: "A", value: 10 }] });
  });

  it("lista numerowana z panelu i kreska w komórce tabeli", () => {
    expect(parseMarkdown("- 1. raz\n- 2. dwa")[0]).toEqual({ type: "list", ordered: true, items: ["raz", "dwa"] });
    expect(parseMarkdown("| A | B |\n| --- | --- |\n| x \\| y | 1 |")[0]).toMatchObject({ rows: [["x | y", "1"]] });
  });
});
