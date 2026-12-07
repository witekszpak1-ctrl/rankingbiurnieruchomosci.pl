import { describe, expect, it } from "vitest";
import { formsFrom, offerFrom } from "../lib/analiza/crawl";
import { checkCompleteness } from "../lib/kompletnosc";
import type { SiteInventory } from "../lib/analiza/crawl";
import type { Site } from "../lib/types";

const offerHtml = `<html><head><title>Mieszkanie 3 pokoje Gdańsk | Biuro</title><meta property="og:image" content="https://firma.pl/foto/1.jpg"></head>
<body><h1>Mieszkanie 3 pokoje, Gdańsk Oliwa</h1><p>Cena: 719 tys. zł</p><p>Powierzchnia: 62,5 m2</p><p>3 pokoje</p><p>Lokalizacja: Gdańsk</p></body></html>`;

describe("oferty ze starej strony", () => {
  it("czyta ofertę z jej podstrony", () => {
    const o = offerFrom(offerHtml, "https://firma.pl/oferta/12345");
    expect(o).not.toBeNull();
    expect(o!.price).toMatch(/719 tys/);
    expect(o!.area).toBe("62,5 m²");
    expect(o!.rooms).toBe("3");
    expect(o!.photos[0]).toBe("https://firma.pl/foto/1.jpg");
  });
  it("pomija listy ofert i adresy bez numeru", () => {
    expect(offerFrom(offerHtml.replace(/<h1>.*<\/h1>/, "<h1>Mieszkania na sprzedaż</h1>"), "https://firma.pl/oferta/12345")).toBeNull();
    expect(offerFrom(offerHtml, "https://firma.pl/oferta")).toBeNull();
  });
});

describe("formularze", () => {
  it("bierze formularz zgłoszenia z polami, pomija wyszukiwarkę", () => {
    const html = `<form><input name="q" placeholder="Szukaj"><select name="typ"><option>Dom</option></select></form>
<h2>Wycena nieruchomości</h2><form><label for="a">Imię*</label><input id="a" name="imie" required>
<label for="b">Telefon</label><input id="b" type="tel" name="tel"><label for="c">Metraż</label><input id="c" type="number" name="m">
<select name="rodzaj"><option>Wybierz</option><option>Mieszkanie</option><option>Dom</option></select><input type="hidden" name="_t"><button>Zamów wycenę</button></form>`;
    const f = formsFrom(html, "https://firma.pl/wycena", "Wycena");
    expect(f).toHaveLength(1);
    expect(f[0].title).toBe("Wycena nieruchomości");
    expect(f[0].button).toBe("Zamów wycenę");
    expect(f[0].fields.map((x) => x.label)).toEqual(["Imię", "Telefon", "Metraż", "rodzaj"]);
    expect(f[0].fields[3].options).toEqual(["Mieszkanie", "Dom"]);
    expect(f[0].fields[0].required).toBe(true);
  });
});

describe("kontrola kompletności", () => {
  const inv: SiteInventory = {
    crawledAt: 0,
    pages: [],
    offers: [
      { title: "Dom A", price: "1 mln zł", area: "100 m²", place: "", rooms: "", photos: ["https://x/1.jpg"], url: "https://firma.pl/o/1001" },
      { title: "Dom B", price: "2 mln zł", area: "200 m²", place: "", rooms: "", photos: [], url: "https://firma.pl/o/1002" },
    ],
    forms: [{ url: "", title: "Wycena", button: "Wyślij", fields: [{ label: "Metraż", type: "number", options: [], required: false }] }],
    photos: [],
    limitReached: false,
    failed: 0,
  } as SiteInventory;

  it("wskazuje brakującą ofertę i formularz", () => {
    const site = { blocks: [{ type: "oferty", title: "", items: [{ title: "Dom A", url: "https://firma.pl/o/1001", photo: "/api/zdjecia/x/a.jpg" }] }] } as unknown as Site;
    const c = checkCompleteness(inv, site);
    expect(c.ok).toBe(false);
    const oferty = c.items.find((i) => i.label === "Oferty")!;
    expect(oferty.missing).toEqual(["Dom B (2 mln zł)"]);
    expect(c.items.find((i) => i.label.startsWith("Formularze"))!.ok).toBe(false);
  });
  it("wszystko przeniesione = ok", () => {
    const site = {
      blocks: [
        { type: "oferty", title: "", items: [{ title: "Dom A", url: "https://firma.pl/o/1001", photo: "/a.jpg" }, { title: "Dom B", url: "https://firma.pl/o/1002" }] },
        { type: "formularz", title: "Wycena", lead: "", button: "Wyślij", fields: [] },
      ],
    } as unknown as Site;
    expect(checkCompleteness(inv, site).ok).toBe(true);
  });
});
