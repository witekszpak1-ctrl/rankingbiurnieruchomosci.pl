import { describe, expect, it } from "vitest";
import { summarize } from "../lib/baza-analiza";
import { parsePage } from "../lib/analiza/parse";
import type { Report } from "../lib/analiza/types";

describe("skrót analizy hurtowej", () => {
  it("bierze wyniki szybkości, SEO, werdykt wieku i złe wyniki", () => {
    const html = `<html><head><title>Biuro</title></head><body><table><tr><td>x</td></tr></table><p>© 2012 Biuro</p></body></html>`;
    const r = {
      domain: "biuro.pl",
      checkedAt: 1,
      page: { url: "http://biuro.pl/", status: 200, ms: 100, bytes: html.length, ...parsePage(html, "http://biuro.pl/") },
      pageError: null,
      subpages: [],
      speed: { mobile: { strategy: "mobile", performance: 22, seo: 70, accessibility: 60, lcpMs: 9100 } as never, desktop: { strategy: "desktop", performance: 55 } as never, error: null },
      ai: { robotsTxt: false, blockedBots: [], sitemap: false, llmsTxt: false },
      findings: [
        { area: "telefon", level: "zle", title: "Strona nie dopasowuje się do telefonu", text: "" },
        { area: "tresc", level: "uwaga", title: "Brak opisu", text: "" },
      ],
    } as unknown as Report;
    const q = summarize(r);
    expect([q.mobile, q.desktop, q.seo, q.lcpMs]).toEqual([22, 55, 70, 9100]);
    expect(q.bad).toEqual(["Strona nie dopasowuje się do telefonu"]);
    expect(q.warn).toBe(1);
    expect(q.verdict?.level).toBe("stara");
    expect(q.error).toBeNull();
  });
});
