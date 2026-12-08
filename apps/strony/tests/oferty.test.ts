import { describe, expect, it } from "vitest";
import { csvToInputs, guessKind, parseArea, parseListingHtml, parsePrice } from "../lib/oferty";

describe("oferty: liczby", () => {
  it("cena", () => {
    expect(parsePrice("450 000 zł")).toBe(450000);
    expect(parsePrice("1.250.000,00 PLN")).toBe(1250000);
    expect(parsePrice("2 500 zł/mc")).toBe(2500);
    expect(parsePrice("do uzgodnienia")).toBeNull();
  });
  it("metraż", () => {
    expect(parseArea("54,3 m²")).toBe(54.3);
    expect(parseArea(70)).toBe(70);
  });
  it("rodzaj", () => {
    expect(guessKind("Dom wolnostojący z ogrodem")).toBe("dom");
    expect(guessKind("Działka budowlana 1200 m2")).toBe("dzialka");
    expect(guessKind("Mieszkanie 3 pokoje")).toBe("mieszkanie");
  });
});

describe("oferty: import", () => {
  it("JSON-LD i og:image", () => {
    const html = `<html><head><meta property="og:title" content="X"><meta property="og:image" content="https://cdn.example.com/a.jpg">
      <script type="application/ld+json">{"@type":"Product","name":"Mieszkanie 2 pokoje, Mokotów","description":"Jasne mieszkanie 48 m2","offers":{"@type":"Offer","price":"599000"}}</script></head></html>`;
    const r = parseListingHtml(html, "https://biuro.pl/oferta/1");
    expect(r.title).toBe("Mieszkanie 2 pokoje, Mokotów");
    expect(r.price).toBe(599000);
    expect(r.area).toBe(48);
    expect(r.photos).toEqual(["https://cdn.example.com/a.jpg"]);
    expect(r.kind).toBe("mieszkanie");
  });
  it("Otodom __NEXT_DATA__", () => {
    const ad = {
      title: "Dom 150 m2 Konstancin",
      description: "<p>Piękny dom</p>",
      characteristics: [
        { key: "price", value: "1890000" },
        { key: "m", value: "150" },
        { key: "rooms_num", value: "5" },
      ],
      location: { address: { city: { name: "Konstancin-Jeziorna" } } },
      images: [{ large: "https://ireland.apollo.olxcdn.com/x.jpg" }],
      target: { OfferType: "sell" },
    };
    const html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { ad } } })}</script>`;
    const r = parseListingHtml(html, "https://www.otodom.pl/pl/oferta/dom-ID123");
    expect(r.title).toBe("Dom 150 m2 Konstancin");
    expect(r.price).toBe(1890000);
    expect(r.area).toBe(150);
    expect(r.rooms).toBe(5);
    expect(r.place).toBe("Konstancin-Jeziorna");
    expect(r.photos?.[0]).toBe("https://ireland.apollo.olxcdn.com/x.jpg");
    expect(r.kind).toBe("dom");
  });
  it("CSV z polskimi nagłówkami", () => {
    const csv = 'Tytuł;Cena;Metraż;Miejscowość;Opis;Zdjęcia\n"Kawalerka, centrum";"289 000 zł";"27,5";Kraków;"Opis; z średnikiem";https://a.pl/1.jpg https://a.pl/2.jpg\n';
    const [x] = csvToInputs(csv);
    expect(x.title).toBe("Kawalerka, centrum");
    expect(x.price).toBe(289000);
    expect(x.area).toBe(27.5);
    expect(x.place).toBe("Kraków");
    expect(x.description).toBe("Opis; z średnikiem");
    expect(x.photos).toHaveLength(2);
  });
});

describe("oferty: strony z programów biur", () => {
  it("zdjęcia z galerii i tytuł bez 'Szczegóły -'", () => {
    const html = `<html><head><title>Szczegóły - Lokal Wynajem, Świdnica, Numer oferty: 65509</title></head><body>
      <img src="/img/logo.jpg"><img data-src="/foto/oferta/1.jpg" src="data:image/gif;base64,x"><img src="https://biuro.pl/foto/oferta/2.webp?v=1"><img src="/ikony/tel.png"></body></html>`;
    const l = parseListingHtml(html, "https://biuro.pl/oferta/65509");
    expect(l.title).toBe("Lokal Wynajem, Świdnica");
    expect(l.photos).toEqual(["https://biuro.pl/foto/oferta/1.jpg", "https://biuro.pl/foto/oferta/2.webp?v=1"]);
  });
});
