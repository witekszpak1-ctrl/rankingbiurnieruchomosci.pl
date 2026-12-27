import { describe, expect, it } from "vitest";

import {
  awardMailContent,
  buildAwardQueue,
  decodeUnsubscribeEmail,
  pickAwardEmail,
  unsubscribeToken,
  unsubscribeUrl,
  verifyUnsubscribe,
  type AwardCard,
  type ContactEmail,
  type QueueInput,
  type Recipient, cityProof
} from "../lib/award-mail";
import type { CityLeaders } from "../lib/awards";

type Leader = CityLeaders<AwardCard>["leaders"][number];

function leader(id: string, position: number, opts: Partial<Leader> = {}): Leader {
  return {
    listingId: `l-${id}`,
    brandId: `b-${id}`,
    name: `Biuro ${id.toUpperCase()}`,
    slug: `biuro-${id}`,
    cityName: "Kraków",
    citySlug: "krakow",
    host: `${id}.pl`,
    startDate: null,
    hasPublicPrices: false,
    verificationScore: null,
    registryConfirmed: true,
    servicesCount: 0,
    offersCount: 0,
    position,
    score: 90 - position,
    breakdown: [],
    ...opts,
  } as Leader;
}

const mail = (brand: string, email: string, extra: Partial<ContactEmail> = {}): ContactEmail => ({ brandId: `b-${brand}`, email, emailKind: "role", mxOk: true, ...extra });

function input(overrides: Partial<QueueInput> = {}): QueueInput {
  return {
    leaders: [
      { cityName: "Warszawa", citySlug: "warszawa", count: 200, leaders: [leader("a", 1, { cityName: "Warszawa", citySlug: "warszawa" }), leader("b", 2, { cityName: "Warszawa", citySlug: "warszawa" }), leader("c", 3, { cityName: "Warszawa", citySlug: "warszawa" })] },
      { cityName: "Kraków", citySlug: "krakow", count: 100, leaders: [leader("d", 1), leader("a", 2), leader("e", 3)] },
    ],
    contacts: [mail("a", "biuro@a.pl"), mail("b", "kontakt@b.pl"), mail("c", "info@c.pl"), mail("d", "biuro@d.pl"), mail("e", "biuro@e.pl")],
    suppressed: new Set(),
    removalBrands: new Set(),
    sentBrands: new Set(),
    sentEmails: new Set(),
    ...overrides,
  };
}

describe("pickAwardEmail", () => {
  it("woli adres w domenie strony i adres ogólny, pomija domeny bez poczty", () => {
    const contacts = [mail("x", "jan@gmail.com", { emailKind: "unknown" }), mail("x", "biuro@firma.pl"), mail("x", "kontakt@zla.pl", { mxOk: false })];
    expect(pickAwardEmail(contacts, "www.firma.pl")).toBe("biuro@firma.pl");
    expect(pickAwardEmail([mail("x", "nie-adres")], "firma.pl")).toBeNull();
    expect(pickAwardEmail([mail("x", "kontakt@zla.pl", { mxOk: false })], "zla.pl")).toBeNull();
  });
});

describe("buildAwardQueue", () => {
  it("każda firma raz, z najlepszym miejscem; najpierw 1. miejsca od największych miast", () => {
    const { queue, skipped } = buildAwardQueue(input());
    expect(queue.map((r) => [r.brandId, r.place, r.cityName])).toEqual([
      ["b-a", 1, "Warszawa"],
      ["b-d", 1, "Kraków"],
      ["b-b", 2, "Warszawa"],
      ["b-c", 3, "Warszawa"],
      ["b-e", 3, "Kraków"],
    ]);
    expect(skipped).toEqual([]);
  });

  it("pomija wysłanych, wypisanych, proszących o usunięcie, bez adresu i powtórzone adresy", () => {
    const { queue, skipped } = buildAwardQueue(
      input({
        contacts: [mail("a", "biuro@a.pl"), mail("b", "KONTAKT@b.pl"), mail("c", "info@c.pl"), mail("d", "biuro@a.pl")],
        suppressed: new Set(["kontakt@b.pl"]),
        removalBrands: new Set(["b-c"]),
        sentBrands: new Set(),
        sentEmails: new Set(),
      }),
    );
    expect(queue.map((r) => r.brandId)).toEqual(["b-a"]);
    expect(Object.fromEntries(skipped.map((s) => [s.brandId, s.reason]))).toEqual({
      "b-d": "email_taken",
      "b-b": "suppressed",
      "b-c": "removal",
      "b-e": "no_email",
    });
    const again = buildAwardQueue(input({ sentBrands: new Set(["b-a"]), sentEmails: new Set(["biuro@a.pl"]) }));
    expect(again.skipped.find((s) => s.brandId === "b-a")?.reason).toBe("already_sent");
    expect(again.queue.map((r) => r.brandId)).not.toContain("b-a");
  });
});

describe("link wypisania", () => {
  it("podpis działa tylko dla tego adresu i klucza", () => {
    const t = unsubscribeToken("Biuro@A.pl", "sekret");
    expect(verifyUnsubscribe("biuro@a.pl", t, "sekret")).toBe(true);
    expect(verifyUnsubscribe("biuro@b.pl", t, "sekret")).toBe(false);
    expect(verifyUnsubscribe("biuro@a.pl", t, "inny")).toBe(false);
    expect(verifyUnsubscribe("biuro@a.pl", "krotki", "sekret")).toBe(false);
  });
  it("adres w linku wraca po odkodowaniu", () => {
    const url = new URL(unsubscribeUrl("https://rankingbiurnieruchomosci.pl", "Biuro@A.pl", "sekret"));
    expect(url.pathname).toBe("/wypisz");
    expect(decodeUnsubscribeEmail(url.searchParams.get("e"))).toBe("biuro@a.pl");
    expect(decodeUnsubscribeEmail("!!!")).toBeNull();
  });
});

describe("treść maila", () => {
  const r: Recipient = { brandId: "b", listingId: "l", name: "MAXON Nieruchomości", slug: "maxon", citySlug: "warszawa", cityName: "Warszawa", cityCount: 203, place: 1, score: 92, email: "biuro@maxon.pl" };
  const m = awardMailContent(r, {
    siteUrl: "https://rankingbiurnieruchomosci.pl",
    inCity: "w Warszawie",
    date: "3 grudnia 2026",
    edition: 2026,
    operatorName: "Luk Chok",
    operatorAddress: "Koh Samui, Tajlandia",
    unsubscribeUrl: "https://rankingbiurnieruchomosci.pl/wypisz?e=x&t=y",
  });
  it("temat i najważniejsze zdania", () => {
    expect(m.subject).toBe("Wyróżnienie 2026: MAXON Nieruchomości, 1. miejsce w rankingu biur nieruchomości w Warszawie");
    expect(m.text).toContain("MAXON Nieruchomości zajmuje 1. miejsce wśród 203 biur nieruchomości w Warszawie w rankingu rankingbiurnieruchomosci.pl (stan na 3 grudnia 2026).");
    expect(m.text).toContain("Profil i wynik: https://rankingbiurnieruchomosci.pl/warszawa/maxon");
    expect(m.text).toContain("https://rankingbiurnieruchomosci.pl/dla-firm");
    expect(m.text).toContain("https://rankingbiurnieruchomosci.pl/wypisz?e=x&t=y");
    expect(m.text).toContain("Administrator serwisu: Luk Chok, Koh Samui, Tajlandia");
  });
  it("bez oferty, bez ChatGPT i bez długich myślników", () => {
    expect(m.text).not.toMatch(/chatgpt|oferta|rabat|pakiet|cena/i);
    expect(m.subject + m.text).not.toMatch(/[–—]/);
  });
});

describe("dowód miasta", () => {
  const d = { registry: null, addresses: [] as string[], source: null };
  it("rejestr, adres z kodem albo Mapy; wzmianka i podobna nazwa to za mało", () => {
    expect(cityProof("Kraków", { ...d, registry: "KRAKÓW" })).toBe("rejestr");
    expect(cityProof("Nowa Sól", { ...d, addresses: ["ul. Polna 1, 67-100  Nowa Sól"] })).toBe("adres");
    expect(cityProof("Ełk", { ...d, source: "mapy" })).toBe("mapy");
    expect(cityProof("Ząb", { ...d, addresses: ["05-091 Ząbki, ząb"], source: "wzmianka" })).toBeNull();
    expect(cityProof("Red", { ...d, registry: "Kraków", addresses: ["30-102 Kraków, Red House"] })).toBeNull();
    expect(cityProof("Dąbrowa", { ...d, addresses: ["41-300 Dąbrowa Górnicza"] })).toBeNull();
    expect(cityProof("Dąbrowa Górnicza", { ...d, addresses: ["41-300 Dąbrowa Górnicza Polska"] })).toBe("adres");
  });
});
