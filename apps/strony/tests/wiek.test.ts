import { describe, expect, it } from "vitest";
import { siteVerdict } from "../lib/analiza/findings";
import { ageFacts, parsePage } from "../lib/analiza/parse";
import type { Report } from "../lib/analiza/types";

const base = (html: string, url = "https://firma.pl/", perf: number | null = 80): Omit<Report, "findings"> => ({
  domain: "firma.pl",
  checkedAt: new Date("2026-12-07").getTime(),
  page: { url, status: 200, ms: 100, bytes: html.length, ...parsePage(html, url) },
  pageError: null,
  subpages: [],
  speed: { mobile: perf == null ? null : ({ strategy: "mobile", performance: perf } as never), desktop: null, error: null },
  ai: { robotsTxt: true, blockedBots: [], sitemap: true, llmsTxt: false },
});

const RICH = `<main>${"Sprzedajemy mieszkania domy i działki w całym regionie ".repeat(40)}<img src="/a.jpg"><img src="/b.jpg"><img src="/c.jpg"></main>`;

describe("wiek strony", () => {
  it("czyta rok z zakresu w stopce i stare technologie", () => {
    const a = ageFacts(`<table><tr><td><font>a</font><font>b</font><font>c</font></td></tr></table><table></table><table></table><center>x</center><script src="/js/jquery-1.8.3.min.js"></script><p>© 2009-2016 Biuro</p>`, 2026);
    expect(a.copyrightYear).toBe(2016);
    expect(a.jquery).toBe("1.8.3");
    expect(a.oldTech).toEqual(expect.arrayContaining(["formatowanie znacznikami <font>", "znacznik <center>", "układ strony na tabelach"]));
  });
  it("rok wstawiany skryptem nie liczy się", () => {
    expect(ageFacts(`<footer>© 2015 <script>document.write(new Date().getFullYear())</script></footer>`, 2026).copyrightYear).toBeNull();
  });
  it("stara strona bez telefonu i https", () => {
    const v = siteVerdict(base(`<html><body><table></table><table></table><table></table><p>Copyright 2014 Biuro</p></body></html>`, "http://firma.pl/", 25));
    expect(v?.level).toBe("stara");
  });
  it("nowa strona jest porządna", () => {
    const v = siteVerdict(base(`<html><head><meta name="viewport" content="width=device-width"></head><body>${RICH}<footer>© 2026 Biuro</footer></body></html>`));
    expect(v).toMatchObject({ level: "porzadna", points: 0 });
  });
  it("do odświeżenia", () => {
    const v = siteVerdict(base(`<html><head><meta name="viewport" content="width=device-width"></head><body>${RICH}<footer>© 2023 Biuro</footer></body></html>`, "https://firma.pl/", 40));
    expect(v?.level).toBe("do-odswiezenia");
  });
});

describe("przestarzała strona mimo nowego roku w stopce", () => {
  it("szablon Asari i koszyk sklepu dają starą stronę", () => {
    const v = siteVerdict(base(`<html><head><meta name="viewport" content="width=device-width"><link href="/wp-content/themes/asaritemplate5/s.css"></head><body><a href="/koszyk/">Koszyk</a>${RICH}<footer>© 2026</footer></body></html>`));
    expect(v?.level).toBe("stara");
  });
});
