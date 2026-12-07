import { describe, expect, it } from "vitest";
import { scoreSite } from "../lib/analiza/oceny";

describe("oceny 1-5", () => {
  it("szablon bez treści i słaby wygląd dają niską ocenę ogólną", () => {
    const s = scoreSite({ design: 1, mobile: 80, desktop: 95, seo: 90, viewport: true, verdict: { level: "stara", points: 5, reasons: [] }, words: 80, photos: 1, template: "Asari", shop: true, phones: 1, emails: 1, forms: 0 });
    expect(s.wyglad).toBe(1);
    expect(s.tresc).toBe(1);
    expect(s.nowoczesnosc).toBe(1);
    expect(s.ogolna).toBeLessThanOrEqual(2);
  });
  it("dobra strona", () => {
    const s = scoreSite({ design: 5, mobile: 92, desktop: 98, seo: 100, viewport: true, verdict: { level: "porzadna", points: 0, reasons: [] }, words: 900, photos: 10, phones: 1, emails: 1, forms: 1 });
    expect(s.ogolna).toBe(5);
  });
  it("bez pomiaru szybkości nie zgaduje", () => {
    expect(scoreSite({ viewport: true }).szybkosc).toBeNull();
  });
  it("słaby wynik na telefonie wystarczy do przeróbki", () => {
    const s = scoreSite({ design: 5, mobile: 62, desktop: 95, seo: 100, viewport: true });
    expect(s.redo[0]).toContain("telefonie");
  });
});

describe("przestarzała strona nie dostaje dobrej oceny", () => {
  it("szablon ogranicza wygląd i ocenę ogólną", () => {
    const s = scoreSite({ design: 3, mobile: 98, desktop: 100, seo: 100, viewport: true, verdict: { level: "stara", points: 2, reasons: [] }, words: 900, photos: 10, template: "Asari", phones: 1, emails: 1, forms: 1 });
    expect(s.wyglad).toBe(2);
    expect(s.ogolna).toBeLessThanOrEqual(2);
  });
});
