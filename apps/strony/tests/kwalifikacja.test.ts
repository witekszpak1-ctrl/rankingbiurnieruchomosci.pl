import { describe, expect, it } from "vitest";
import { qualifyText } from "../lib/aplikacje";

describe("qualifyText", () => {
  it("bierze tylko opcje z listy i jedną odpowiedź w pytaniu pojedynczym", () => {
    const data: Record<string, string[]> = {
      branza: ["Nieruchomości", "Inna"],
      problem: ["Oferty i wyceny robione ręcznie", "hakowanie", "Faktury, umowy i dokumenty"],
      budzet: ["1 mln"],
    };
    const t = qualifyText((n) => data[n] ?? []);
    expect(t).toContain("Branża: Nieruchomości");
    expect(t).not.toContain("Inna");
    expect(t).toContain("Co najbardziej zabiera Wam czas: Oferty i wyceny robione ręcznie, Faktury, umowy i dokumenty");
    expect(t).not.toContain("hakowanie");
    expect(t).not.toContain("Budżet");
  });
});
