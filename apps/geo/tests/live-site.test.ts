import { describe, expect, it } from "vitest";

import { ownNames } from "@/lib/live/run";
import { detectCity, detectIndustry, detectName, domainLabel, htmlToText, resolvePlace } from "@/lib/live/site";

const CITIES = ["Kraków", "Warszawa", "Wrocław", "Gliwice", "Bielsko-Biała", "Zielona Góra"];

describe("nazwa firmy ze strony", () => {
  it("dane strukturalne mają pierwszeństwo", () => {
    const html = `<html><head><title>Mieszkania na sprzedaż | Strona</title><script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite","name":"Strona"},{"@type":"RealEstateAgent","name":"Kowalski Nieruchomości","address":{"addressLocality":"Kraków"}}]}</script></head></html>`;
    expect(detectName(html, "kowalski.pl")).toEqual({ name: "Kowalski Nieruchomości", source: "dane strukturalne" });
  });
  it("og:site_name, potem część tytułu z nazwą domeny", () => {
    expect(detectName(`<meta property="og:site_name" content="Agencja Żółw &amp; Syn">`, "zolw.pl").name).toBe("Agencja Żółw & Syn");
    expect(detectName(`<title>Biura nieruchomości Kraków - mieszkania | Metrohouse</title>`, "metrohouse.pl").name).toBe("Metrohouse");
  });
  it("bez danych: nazwa z domeny", () => {
    expect(detectName("<html><body>nic</body></html>", "biuro-kowalski.pl")).toEqual({ name: "Biuro-kowalski", source: "adres strony" });
    expect(domainLabel("metrohouse.com.pl")).toBe("metrohouse");
  });
});

describe("miasto firmy", () => {
  it("adres z JSON-LD", () => {
    const html = `<script type="application/ld+json">{"@type":"LocalBusiness","address":{"@type":"PostalAddress","addressLocality":"krakow"}}</script>`;
    expect(detectCity(html, CITIES)).toEqual({ city: "Kraków", source: "adres w danych strukturalnych" });
  });
  it("kod pocztowy, także z doklejonym słowem", () => {
    expect(detectCity("<footer>ul. Długa 5, 44-100 Gliwice Telefon 123</footer>", CITIES)?.city).toBe("Gliwice");
    expect(detectCity("<p>43-300 Bielsko-Biała</p>", CITIES)?.city).toBe("Bielsko-Biała");
    expect(detectCity("<p>34-400 Nowy Targ, Polska</p>", CITIES)?.city).toBe("Nowy Targ");
    expect(detectCity("<p>34-400 Nowy Targ Telefon 600</p>", CITIES)?.city).toBe("Nowy Targ");
    expect(detectCity("<p>47-200 Kędzierzyn-Koźle Polska</p>", CITIES)?.city).toBe("Kędzierzyn-Koźle");
    expect(resolvePlace("Zielona Góra Kontakt", CITIES)).toBe("Zielona Góra");
  });
  it("najczęściej wymieniane miasto tylko przy wyraźnej przewadze", () => {
    expect(detectCity("<p>Mieszkania w Krakowie. Kraków i okolice. Dom w Krakowie.</p>", CITIES)?.city).toBe("Kraków");
    expect(detectCity("<p>Kraków, Warszawa, Kraków, Warszawa</p>", CITIES)).toBeNull();
    expect(detectCity("<p>Brak miasta</p>", CITIES)).toBeNull();
  });
});

describe("branża", () => {
  it("rozpoznaje po słowach kluczowych z przewagą", () => {
    expect(detectIndustry("<title>Biuro nieruchomości</title><h1>Pośrednictwo w obrocie nieruchomościami</h1>")?.slug).toBe("nieruchomosci");
    expect(detectIndustry("<title>Biuro rachunkowe</title><p>księgowość, kadry i płace</p>")?.slug).toBe("rachunkowe");
    expect(detectIndustry("<title>Fotowoltaika i pompy ciepła</title>")?.slug).toBe("oze");
  });
  it("bez pewności zwraca null", () => {
    expect(detectIndustry("<title>Kancelaria prawna</title><p>prawo rodzinne</p>")).toBeNull();
  });
});

describe("warianty nazwy badanej firmy", () => {
  it("bez nazwy miasta i z domeną", () => {
    expect(ownNames("Kowalski Nieruchomości Kraków", "kowalski-dom.pl", "Kraków")).toEqual(["Kowalski Nieruchomości Kraków", "Kowalski Nieruchomości", "kowalski-dom"]);
    expect(ownNames("Metrohouse", "metrohouse.pl", "Warszawa")).toEqual(["Metrohouse", "metrohouse"]);
  });
});

it("tekst strony bez skryptów i znaczników", () => {
  expect(htmlToText("<p>Ala&nbsp;ma</p><script>x()</script><style>.a{}</style><b>kota</b>")).toBe("Ala ma kota");
});
