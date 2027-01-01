import { describe, expect, it } from "vitest";

import { neighbour, parseItem, safeBack, shortTime, splitQuote, threadState, withParam } from "../lib/skrzynka";

const ID = "00000000-0000-4000-8000-000000000001";

describe("skrzynka zgłoszeń i poczty", () => {
  it("odcina cytat poprzedniej wiadomości, ale niczego nie gubi", () => {
    expect(splitQuote("Dziękuję\n\nW dniu 1.01.2027 o 17:20 portal napisał(a):\n> Dzień dobry")).toEqual({ text: "Dziękuję", quote: "W dniu 1.01.2027 o 17:20 portal napisał(a):\n> Dzień dobry" });
    expect(splitQuote("Tak\n\nOn Fri, Jan 1, 2027 at 5:20 PM Portal <a@b.pl>\nwrote:\n> x").text).toBe("Tak");
    expect(splitQuote("Ok\n> stare\n> stare2").quote).toBe("> stare\n> stare2");
    // Odpowiedź pisana pod cytatem albo między nim: całość zostaje na widoku.
    expect(splitQuote("> pytanie\nodpowiedź")).toEqual({ text: "> pytanie\nodpowiedź", quote: null });
    expect(splitQuote("Wstęp\n> pytanie\nodpowiedź").quote).toBeNull();
    expect(splitQuote("W dniu 5 stycznia otwieramy biuro.").quote).toBeNull();
  });
  it("data na liście jest w czasie tajskim", () => {
    const now = new Date("2027-01-01T11:00:00Z");
    expect(shortTime(new Date("2026-12-31T18:30:00Z"), now)).toBe("01:30");
    expect(shortTime(new Date("2026-12-31T10:00:00Z"), now)).toBe("wczoraj");
    expect(shortTime(new Date("2026-12-20T10:00:00Z"), now)).toBe("20 gru");
    expect(shortTime(new Date("2026-03-02T10:00:00Z"), now)).toContain("2026");
  });
  it("stan rozmowy pomija potwierdzenia i maile, które nie wyszły", () => {
    const m = (kind: "potwierdzenie" | "odpowiedz" | "odebrany", status: "sent" | "error" | "new" = "sent") => ({ kind, status, direction: kind === "odebrany" ? "in" : "out" }) as const;
    expect(threadState([m("potwierdzenie")])).toBeNull();
    expect(threadState([m("odebrany", "new"), m("odpowiedz")])).toBe("odpisane");
    expect(threadState([m("odebrany", "new"), m("odpowiedz", "error")])).toBe("odpowiedzial");
  });
  it("adres powrotu prowadzi tylko do skrzynek", () => {
    expect(safeBack(`/admin/zgloszenia?typ=firmy&q=a+b%C5%82&id=claims-${ID}`, "/admin/zgloszenia")).toContain("q=a+b");
    for (const bad of ["https://zly.example", "//zly.example", "/admin/poczta/../x", "/admin/poczta?x=//a", "/admin/pocztaX"]) expect(safeBack(bad, "/admin/poczta")).toBe("/admin/poczta");
    expect(withParam("/admin/poczta?portal=oze", { ok: "Wysłane z a@b.pl.", portal: "" })).toBe("/admin/poczta?ok=Wys%C5%82ane+z+a%40b.pl.");
  });
  it("rozpoznaje zgłoszenie z adresu i sąsiada na liście", () => {
    expect(parseItem(`claims-${ID}`)).toEqual({ source: "claims", id: ID });
    expect(parseItem(`inne-${ID}`)).toBeNull();
    expect(parseItem("claims-1")).toBeNull();
    expect(neighbour(["a", "b", "c"], "b")).toBe("c");
    expect(neighbour(["a", "b"], "b")).toBe("a");
    expect(neighbour(["a"], "a")).toBe("");
  });
});
