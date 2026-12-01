import { describe, expect, it } from "vitest";

import { difficultyLabel, keywordsHref, parseKeywordFilters } from "../lib/seo-view";

describe("filtry badania fraz", () => {
  it("odrzuca nieznane wartości i składa adres bez domyślnych", () => {
    expect(parseKeywordFilters({ portal: "x", strona_nasza: "toString", strona: "-2" })).toEqual({ portal: "nieruchomosci", show: "wszystkie", search: "", page: 1 });
    const f = parseKeywordFilters({ portal: "oze", strona_nasza: "brak", szukaj: " opinie ", strona: "3" });
    expect(keywordsHref(f)).toBe("/admin/seo?portal=oze&strona_nasza=brak&szukaj=opinie&strona=3");
    expect(keywordsHref(parseKeywordFilters({}))).toBe("/admin/seo");
    expect(keywordsHref(parseKeywordFilters({ portal: "prime-us" }))).toBe("/admin/seo?portal=prime-us");
    expect(parseKeywordFilters({ portal: "prime" }).portal).toBe("nieruchomosci"); // frazy są osobno dla USA i Tajlandii
  });
});

describe("difficultyLabel", () => {
  it("opisuje trudność słowami", () => {
    expect(difficultyLabel(null)).toEqual({ label: "-", tone: "neutral" });
    expect(difficultyLabel(0)).toEqual({ label: "łatwa 0", tone: "good" });
    expect(difficultyLabel(45)).toEqual({ label: "średnia 45", tone: "warn" });
    expect(difficultyLabel(60)).toEqual({ label: "trudna 60", tone: "bad" });
  });
});
