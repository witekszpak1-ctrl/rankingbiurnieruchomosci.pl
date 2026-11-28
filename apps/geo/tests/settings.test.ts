import { describe, expect, it } from "vitest";

import { validatePassword } from "@/lib/auth";
import { cleanNip, isValidNip, validateCompany, validateDisplayName, validatePasswordChange } from "@/lib/settings";

describe("NIP", () => {
  it("przyjmuje poprawne numery z sumą kontrolną", () => {
    expect(isValidNip("6000079192")).toBe(true);
    expect(isValidNip("5260250995")).toBe(true);
  });
  it("odrzuca zły format i złą sumę", () => {
    expect(isValidNip("6000079193")).toBe(false);
    expect(isValidNip("600007919")).toBe(false);
    expect(isValidNip("60000791920")).toBe(false);
    expect(isValidNip("60000a9192")).toBe(false);
    expect(isValidNip("")).toBe(false);
  });
  it("odrzuca numer z resztą 10 (nie ma poprawnej cyfry kontrolnej)", () => {
    // 1234567890: suma 6+10+21+8+15+24+35+48+63 = 230, 230 mod 11 = 10
    expect(isValidNip("1234567890")).toBe(false);
  });
  it("czyści spacje, myślniki i przedrostek PL", () => {
    expect(cleanNip(" PL 600-007-91-92 ")).toBe("6000079192");
    expect(cleanNip("600 007 91 92")).toBe("6000079192");
  });
});

describe("dane firmy", () => {
  it("normalizuje domenę i NIP", () => {
    const r = validateCompany({ name: "  Alfa   Nieruchomości ", domain: "https://WWW.Alfa-Nieruchomosci.pl/oferta?x=1", nip: "600-007-91-92" });
    expect(r).toEqual({ ok: true, values: { name: "Alfa Nieruchomości", domain: "alfa-nieruchomosci.pl", nip: "6000079192" } });
  });
  it("domena i NIP są opcjonalne", () => {
    expect(validateCompany({ name: "Firma", domain: "", nip: "" })).toEqual({ ok: true, values: { name: "Firma", domain: null, nip: null } });
  });
  it("wymaga nazwy i ogranicza jej długość", () => {
    expect(validateCompany({ name: "   ", domain: "", nip: "" })).toMatchObject({ ok: false, error: "Podaj nazwę firmy." });
    expect(validateCompany({ name: "x".repeat(201), domain: "", nip: "" }).ok).toBe(false);
  });
  it("odrzuca domeny niebezpieczne (ochrona przed SSRF)", () => {
    for (const d of ["localhost", "127.0.0.1", "http://10.0.0.1/", "192.168.1.1", "firma.local", "ftp://firma.pl", "javascript:alert(1)", "user:pass@firma.pl", "firma.pl:8080", "0x7f.1", "[::1]", "nie domena"]) {
      expect(validateCompany({ name: "Firma", domain: d, nip: "" }).ok, d).toBe(false);
    }
  });
  it("odrzuca zły NIP komunikatem po polsku", () => {
    const r = validateCompany({ name: "Firma", domain: "", nip: "1234567890" });
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.error).toContain("NIP");
  });
  it("w komunikatach nie ma długich myślników", () => {
    const errors = [validateCompany({ name: "", domain: "", nip: "" }), validateCompany({ name: "a", domain: "x", nip: "" }), validateCompany({ name: "a", domain: "", nip: "1" })];
    for (const e of errors) if (!e.ok) expect(e.error).not.toMatch(/[\u2013\u2014]/);
  });
});

describe("imię użytkownika", () => {
  it("puste znaczy brak, długie jest odrzucane", () => {
    expect(validateDisplayName("  ")).toEqual({ ok: true, values: { name: null } });
    expect(validateDisplayName(" Anna  Nowak ")).toEqual({ ok: true, values: { name: "Anna Nowak" } });
    expect(validateDisplayName("x".repeat(121)).ok).toBe(false);
  });
});

describe("zmiana hasła", () => {
  const ok = { current: "stare-haslo-123", next: "nowe-haslo-456", confirm: "nowe-haslo-456" };
  it("przyjmuje poprawną zmianę", () => {
    expect(validatePasswordChange(ok, validatePassword)).toEqual({ ok: true });
  });
  it("wymaga obecnego hasła, długości, zgodności i różnicy", () => {
    expect(validatePasswordChange({ ...ok, current: "" }, validatePassword).ok).toBe(false);
    expect(validatePasswordChange({ ...ok, next: "krotkie", confirm: "krotkie" }, validatePassword)).toMatchObject({ ok: false, error: "Hasło musi mieć co najmniej 10 znaków." });
    expect(validatePasswordChange({ ...ok, confirm: "inne-haslo-789" }, validatePassword).ok).toBe(false);
    expect(validatePasswordChange({ current: "to-samo-haslo-1", next: "to-samo-haslo-1", confirm: "to-samo-haslo-1" }, validatePassword).ok).toBe(false);
  });
});
