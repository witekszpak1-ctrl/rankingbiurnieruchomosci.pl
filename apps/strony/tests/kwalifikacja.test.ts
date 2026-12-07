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

import { wiedzaChunks } from "../lib/aplikacje-czat";
import { APPS_WIEDZA } from "../lib/aplikacje-wiedza";

describe("baza wiedzy czatu", () => {
  it("ma sekcję z zasadami oferty, bez miejsc do uzupełnienia i długich myślników", () => {
    expect(APPS_WIEDZA).toContain("## Oferta flyilo");
    expect(APPS_WIEDZA).not.toContain("DO UZUPEŁNIENIA");
    expect(APPS_WIEDZA).not.toMatch(/[–—]/);
    expect(wiedzaChunks().length).toBeGreaterThan(4);
  });
});
