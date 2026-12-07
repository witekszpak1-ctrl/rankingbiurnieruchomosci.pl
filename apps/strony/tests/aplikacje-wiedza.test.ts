import { describe, expect, it } from "vitest";
import { APPS_WIEDZA, allProblems, field, wiedza } from "../lib/aplikacje-wiedza";
import { wiedzaChunks } from "../lib/aplikacje-czat";

describe("baza wiedzy /aplikacje", () => {
  it("czyta problemy z polami i pytania firm", () => {
    const w = wiedza();
    expect(allProblems().length).toBeGreaterThan(30);
    expect(w.groups.some((g) => g.title === "Biura nieruchomości")).toBe(true);
    expect(w.questions.length).toBeGreaterThan(20);
    for (const p of allProblems()) expect(field(p, "Rozwiązanie")).not.toBe("");
  });
  it("czat dostaje problemy i pytania, bez formularza i długich myślników", () => {
    expect(APPS_WIEDZA).toContain("Leady z portali bez odpowiedzi");
    expect(APPS_WIEDZA).not.toContain("# Pytania kwalifikacyjne");
    expect(APPS_WIEDZA).not.toMatch(/[–—]/);
    expect(wiedzaChunks().length).toBeGreaterThan(60);
  });
});
