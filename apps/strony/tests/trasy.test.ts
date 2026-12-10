import { describe, expect, it } from "vitest";
import { href, internalPath, pickLang } from "../lib/trasy";

describe("trasy stron sprzedażowych", () => {
  it("przepisuje angielskie i niemieckie adresy na polskie foldery", () => {
    expect(internalPath("en", "apps")).toBe("aplikacje");
    expect(internalPath("en", "apps/problems")).toBe("aplikacje/problemy");
    expect(internalPath("de", "3d-webseiten")).toBe("strony-3d");
    expect(internalPath("de", "projekte")).toBe("realizacje");
    expect(internalPath("en", "nie-ma")).toBeNull();
    expect(internalPath("en", "strony")).toBeNull();
  });

  it("wybiera język: ciasteczko, potem przeglądarka, inaczej polski (tylko gotowe języki)", () => {
    expect(pickLang("pl", "de-DE,de;q=0.9")).toBe("pl");
    expect(pickLang(null, "fr-FR,fr;q=0.9")).toBe("pl");
    expect(pickLang("xx", null)).toBe("pl");
    expect(pickLang(null, "en-US,en;q=0.9,pl;q=0.8")).toBe("pl"); // angielski nie jest jeszcze gotowy
  });

  it("buduje adresy z przedrostkiem języka", () => {
    expect(href("pl", "home")).toBe("/pl");
    expect(href("pl", "home", "cennik")).toBe("/pl#cennik");
    expect(href("pl", "strony")).toBe("/pl/strony");
    expect(href("en", "strony")).toBe("/en");
  });
});
