import { describe, expect, it } from "vitest";

import { CONSENT_MAX_AGE_MS, GA4_ID, isProductionHost, parseConsent, serializeConsent } from "@/lib/analytics";
import { portalLabel, portalLabelSql } from "@/lib/portal-label";

const NOW = Date.parse("2026-12-01T12:00:00Z");

describe("zgoda na statystyki (aistats.pl)", () => {
  it("zapis i odczyt w obie strony", () => {
    expect(parseConsent(serializeConsent(true, NOW), NOW)?.statistics).toBe(true);
    expect(parseConsent(serializeConsent(false, NOW), NOW)?.statistics).toBe(false);
  });

  it("brak, śmieci i stara wersja = pytamy ponownie", () => {
    expect(parseConsent(null, NOW)).toBeNull();
    expect(parseConsent("nie-json", NOW)).toBeNull();
    expect(parseConsent(JSON.stringify({ v: 0, statistics: true, at: new Date(NOW).toISOString() }), NOW)).toBeNull();
    expect(parseConsent(JSON.stringify({ v: 1, statistics: "tak", at: new Date(NOW).toISOString() }), NOW)).toBeNull();
  });

  it("zgoda starsza niż rok wygasa", () => {
    const old = serializeConsent(true, NOW - CONSENT_MAX_AGE_MS - 1000);
    expect(parseConsent(old, NOW)).toBeNull();
    expect(parseConsent(serializeConsent(true, NOW - CONSENT_MAX_AGE_MS + 1000), NOW)?.statistics).toBe(true);
  });

  it("Analytics tylko na domenie produkcyjnej", () => {
    expect(isProductionHost("aistats.pl")).toBe(true);
    expect(isProductionHost("www.aistats.pl")).toBe(true);
    expect(isProductionHost("localhost")).toBe(false);
    expect(isProductionHost("aistats.pl.example.com")).toBe(false);
    expect(GA4_ID).toMatch(/^G-[A-Z0-9]{6,12}$/);
  });
});

describe("nazwa portalu w panelu = domena (decyzja właściciela 1.12.2026)", () => {
  it("portal z domeną pokazuje domenę, planowany bez domeny swoją nazwę", () => {
    expect(portalLabel({ domain: "rankingfirmoze.pl", name: "Prąd i Ciepło" })).toBe("rankingfirmoze.pl");
    expect(portalLabel({ domain: "  ", name: "Architekci" })).toBe("Architekci");
    expect(portalLabel({ domain: null, name: "Architekci" })).toBe("Architekci");
  });

  it("wyrażenie SQL bierze domenę, a pusty tekst traktuje jak brak", () => {
    expect(portalLabelSql()).toBe("coalesce(nullif(p.domain, ''), p.name)");
    expect(portalLabelSql("x")).toBe("coalesce(nullif(x.domain, ''), x.name)");
  });
});
