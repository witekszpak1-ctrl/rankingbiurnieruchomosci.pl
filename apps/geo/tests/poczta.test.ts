import { describe, expect, it, vi } from "vitest";

vi.mock("../lib/db", () => ({ query: vi.fn(async () => []) }));

import { confirmation, isAutomatic, parseLogin, portalAddress, portalFrom, portalOf } from "../lib/poczta";
import { missingUids, parseIncoming } from "../lib/poczta-serwer";

const oze = { slug: "oze", name: "Prąd i Ciepło", domain: "rankingfirmoze.pl" };
const biura = { slug: "nieruchomosci", name: "Ranking", domain: "rankingbiurnieruchomosci.pl" };

describe("poczta portali", () => {
  it("adres jest w domenie portalu, a ranking biur zostaje przy info@", () => {
    expect(portalAddress(oze)).toBe("kontakt@rankingfirmoze.pl");
    expect(portalFrom(biura)).toBe("rankingbiurnieruchomosci.pl <info@rankingbiurnieruchomosci.pl>");
  });
  it("potwierdzenie ma firmę, portal i podpis", () => {
    const c = confirmation(oze, "leads", "Alfa");
    expect(c.subject).toBe("Twoje zapytanie do Alfa");
    expect(c.text).toContain("do firmy Alfa wysłane przez rankingfirmoze.pl");
    expect(c.text.endsWith("Pozdrawiamy\nrankingfirmoze.pl\nkontakt@rankingfirmoze.pl")).toBe(true);
    expect(confirmation(oze, "claims", null).subject).toBe("Zgłoszenie firmy");
  });
  it("hasło może mieć dwukropek, a niepełny wpis jest odrzucany", () => {
    expect(parseLogin("a@b.pl:x:y")).toEqual({ user: "a@b.pl", pass: "x:y" });
    expect([parseLogin(null), parseLogin("a@b.pl"), parseLogin("a@b.pl:")]).toEqual([null, null, null]);
  });
  it("rozpoznaje portal i nie myli podobnych domen", () => {
    expect(portalOf(["Ktoś <kontakt@rankingfirmoze.pl>"], [biura, oze])?.slug).toBe("oze");
    expect(portalOf(["kontakt@rankingfirmoze.pl", "info@rankingbiurnieruchomosci.pl"], [biura, oze])?.slug).toBe("oze"); // przekierowanie do wspólnej skrzynki
    expect(portalOf(["x@rankingfirmoze.pl.evil.com"], [oze])).toBeNull();
  });
  it("automaty nie czekają na odpowiedź", () => {
    expect(isAutomatic({ from: "mailer-daemon@x.pl", subject: "zwrot" })).toBe(true);
    expect(isAutomatic({ from: "a@x.pl", subject: "x", autoSubmitted: "auto-replied" })).toBe(true);
    expect(isAutomatic({ from: "a@x.pl", subject: "Pytanie" })).toBe(false);
  });
  it("czyta odebrany mail: portal z nagłówka przekierowania i wątek zgłoszenia", async () => {
    const raw = ["From: Jan <Jan@firma.pl>", "To: undisclosed@example.com", "Envelope-To: kontakt@rankingfirmoze.pl", "Subject: =?UTF-8?B?UHl0YW5pZSDFvMOzxYJ3?=", "Message-ID: <1@firma.pl>", "In-Reply-To: <abc@rankingfirmoze.pl>", "Content-Type: text/plain; charset=utf-8", "", "Dzień dobry"].join("\r\n");
    const find = vi.fn(async () => ({ source: "leads" as const, sourceId: "s1", portal: "oze" }));
    const m = await parseIncoming(Buffer.from(raw), [biura, oze], find);
    expect(find).toHaveBeenCalledWith(["<abc@rankingfirmoze.pl>"], "jan@firma.pl");
    expect(m).toMatchObject({ portal: "oze", from: "jan@firma.pl", fromName: "Jan", subject: "Pytanie żółw", body: "Dzień dobry", source: "leads", sourceId: "s1", status: "new" });
  });
});

it("dociąga tylko starsze maile, których nie ma jeszcze w bazie", () => {
  expect(missingUids([7, 3, 5, 9, 12], 9, "77", new Set(["77-5", "76-3"]))).toEqual([3, 7, 9]);
});
