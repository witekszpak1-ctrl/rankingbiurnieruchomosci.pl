import { describe, expect, it } from "vitest";

import { blogHref, fitLabel, parseBlogFilters } from "../lib/blog-view";

describe("filtry pytań na bloga", () => {
  it("odrzuca nieznane wartości i składa adres", () => {
    expect(parseBlogFilters({ portal: "x", widok: "inne", strona: "0" })).toEqual({ portal: "nieruchomosci", view: "tematy", page: 1, branch: "" });
    expect(blogHref(parseBlogFilters({ portal: "remonty", widok: "pytania", strona: "2" }))).toBe("/admin/seo/blog?portal=remonty&widok=pytania&strona=2");
    expect(blogHref(parseBlogFilters({}))).toBe("/admin/seo/blog");
    expect(blogHref(parseBlogFilters({ portal: "prime" }))).toBe("/admin/seo/blog?portal=prime");
    expect(parseBlogFilters({ portal: "prime-us" }).portal).toBe("nieruchomosci");
  });
});

describe("branże flyilo", () => {
  it("przyjmuje branżę tylko przy flyilo", () => {
    expect(blogHref(parseBlogFilters({ portal: "flyilo", branza: "ksef-i-faktury" }))).toBe("/admin/seo/blog?portal=flyilo&branza=ksef-i-faktury");
    expect(parseBlogFilters({ portal: "flyilo", branza: "nie-ma" }).branch).toBe("");
    expect(parseBlogFilters({ portal: "witek", branza: "ksef-i-faktury" }).branch).toBe("");
  });
});

describe("fitLabel", () => {
  it("opisuje przydatność", () => {
    expect(fitLabel(5)).toEqual({ label: "bardzo przydatny 5/5", tone: "good" });
    expect(fitLabel(3).tone).toBe("warn");
    expect(fitLabel(1)).toEqual({ label: "luźny związek 1/5", tone: "neutral" });
  });
});
