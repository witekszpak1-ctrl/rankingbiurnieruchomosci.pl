import { describe, expect, it } from "vitest";

import { parseContact, type ContactRaw } from "@/lib/contact";
import { passwordHint } from "@/lib/password-hint";

const ok: ContactRaw = { name: "  Jan   Kowalski ", email: "jan@firma.pl", company: "", topic: "pakiety", message: "Dzień dobry, pytanie o pakiet.", consent: true };

describe("parseContact", () => {
  it("czyści pola i zwraca wartości", () => {
    const r = parseContact(ok);
    expect(r).toEqual({ value: { name: "Jan Kowalski", email: "jan@firma.pl", company: null, topic: "pakiety", message: "Dzień dobry, pytanie o pakiet." } });
  });

  it("odrzuca braki i złe wartości", () => {
    expect(parseContact({ ...ok, name: " " })).toHaveProperty("error");
    expect(parseContact({ ...ok, email: "jan@firma" })).toHaveProperty("error");
    expect(parseContact({ ...ok, topic: "spam" })).toHaveProperty("error");
    expect(parseContact({ ...ok, topic: "toString" })).toHaveProperty("error");
    expect(parseContact({ ...ok, message: "krótko" })).toHaveProperty("error");
    expect(parseContact({ ...ok, message: "x".repeat(4001) })).toHaveProperty("error");
    expect(parseContact({ ...ok, consent: false })).toHaveProperty("error");
  });
});

describe("passwordHint", () => {
  it("rośnie z długością i różnorodnością znaków", () => {
    expect(passwordHint("").score).toBe(0);
    expect(passwordHint("abc").score).toBe(1);
    expect(passwordHint("abcdefghij").score).toBe(2);
    expect(passwordHint("abcdefghi1").score).toBe(3);
    expect(passwordHint("Abcdefghijk1!x").score).toBe(4);
  });
});
