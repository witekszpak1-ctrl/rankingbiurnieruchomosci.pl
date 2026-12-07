import { describe, expect, it } from "vitest";
import { emailsFrom } from "../lib/znajdz-mail";

describe("emailsFrom", () => {
  it("woli adres w domenie firmy, pomija techniczne i obrazki", () => {
    const html = `<a href="mailto:noreply@biuro.pl">x</a> biuro&#64;biuro.pl <img src="logo@2x.png"> kontakt [at] gmail.com jan@innafirma.com.pl`;
    expect(emailsFrom(html, "www.biuro.pl")).toEqual(["biuro@biuro.pl", "kontakt@gmail.com"]);
  });
  it("zwraca pustą listę, gdy nie ma adresu", () => {
    expect(emailsFrom("<p>Zadzwoń 600 100 200</p>", "biuro.pl")).toEqual([]);
  });
});

import { wanted } from "../lib/baza-analiza";
import type { Prospect } from "../lib/baza";

describe("wanted (analiza hurtowa tylko z mailem)", () => {
  const base = { brandId: "1", name: "A", city: "B", rankingUrl: null, url: "https://a.pl/", host: "a.pl", site: "potwierdzona", status: "nowa", analysisId: null, note: "", importedAt: 0, updatedAt: 0 } as Prospect;
  it("bierze firmy z mailem", () => expect(wanted({ ...base, email: "a@a.pl" })).toBe(true));
  it("firmę bez maila bierze raz, żeby poszukać maila", () => {
    expect(wanted({ ...base, email: null })).toBe(true);
    expect(wanted({ ...base, email: null, mailCheckedAt: 1 })).toBe(false);
  });
  it("pomija pominięte", () => expect(wanted({ ...base, email: "a@a.pl", status: "pominieta" })).toBe(false));
});
