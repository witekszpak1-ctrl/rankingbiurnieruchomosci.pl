import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isPrivateIp, normalizeSiteUrl } from "../lib/analiza/fetch";
import { buildFindings } from "../lib/analiza/findings";
import { brandColors, parsePage, pickSubpages, links } from "../lib/analiza/parse";
import { blockedAiBots } from "../lib/analiza/run";
import type { Report } from "../lib/analiza/types";
import { verifyStripeSignature } from "../lib/stripe";

describe("adres strony do analizy", () => {
  it("przyjmuje zwykłe domeny i pełne adresy", () => {
    expect(normalizeSiteUrl("firma.pl")).toEqual({ url: "https://firma.pl", domain: "firma.pl" });
    expect(normalizeSiteUrl(" https://www.Firma.pl/oferta ")).toEqual({ url: "https://www.firma.pl/oferta", domain: "firma.pl" });
  });
  it("odrzuca IP, localhost, porty, dane logowania i inne schematy", () => {
    for (const bad of ["127.0.0.1", "http://10.0.0.1", "localhost", "intranet.local", "http://a:b@firma.pl", "firma.pl:8080", "ftp://firma.pl", "javascript:alert(1)", "[::1]"]) {
      expect(normalizeSiteUrl(bad), bad).toBeNull();
    }
  });
  it("rozpoznaje adresy prywatne", () => {
    for (const ip of ["10.1.2.3", "192.168.0.10", "172.20.0.1", "127.0.0.1", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1"]) expect(isPrivateIp(ip), ip).toBe(true);
    for (const ip of ["8.8.8.8", "185.10.10.10", "2a00:1450:4001::1"]) expect(isPrivateIp(ip), ip).toBe(false);
  });
});

describe("robots.txt i roboty AI", () => {
  it("wykrywa blokadę konkretnego robota i blokadę dla wszystkich", () => {
    expect(blockedAiBots("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /")).toEqual(["GPTBot"]);
    expect(blockedAiBots("User-agent: *\nDisallow: /")).toContain("ClaudeBot");
    expect(blockedAiBots("User-agent: *\nDisallow: /wp-admin/")).toEqual([]);
    expect(blockedAiBots("User-agent: ClaudeBot\nUser-agent: PerplexityBot\nDisallow: /")).toEqual(["ClaudeBot", "PerplexityBot"]);
  });
});

describe("odczyt strony", () => {
  const html = `<!doctype html><html lang="pl"><head><title>Biuro Nieruchomości Kowalski | Gdańsk</title>
    <meta name="description" content="Sprzedaż i wynajem mieszkań w Gdańsku."><meta name="viewport" content="width=device-width">
    <meta name="theme-color" content="#0f3d5e"><style>.btn{background:#e39b2d} .x{color:#ffffff}</style>
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"RealEstateAgent","name":"Kowalski"}</script></head>
    <body><header><img src="/img/logo.png" alt="Kowalski logo"></header><h1>Sprzedamy Twoje mieszkanie</h1><h2>Sprzedaż</h2><h2>Wynajem</h2>
    <a href="tel:+48500100200">500 100 200</a> <a href="mailto:biuro@kowalski.pl">napisz</a> <a href="https://wa.me/48500100200">WhatsApp</a>
    <a href="/kontakt">Kontakt</a> <a href="/o-nas">O nas</a> <a href="https://facebook.com/kowalski">FB</a>
    <form><input name="tel"></form><img src="/img/dom.jpg"><img src="/img/m.jpg" alt="Mieszkanie"></body></html>`;
  const p = parsePage(html, "https://kowalski.pl/");
  it("czyta podstawowe fakty", () => {
    expect(p.title).toBe("Biuro Nieruchomości Kowalski | Gdańsk");
    expect(p.viewport).toBe(true);
    expect(p.h1).toEqual(["Sprzedamy Twoje mieszkanie"]);
    expect(p.phones).toEqual(["+48 500 100 200"]);
    expect(p.emails).toEqual(["biuro@kowalski.pl"]);
    expect(p.whatsapp).toEqual(["48500100200"]);
    expect(p.forms).toBe(1);
    expect(p.jsonLd).toEqual(["RealEstateAgent"]);
    expect(p.logo).toBe("https://kowalski.pl/img/logo.png");
    expect(p.imagesNoAlt).toBe(1);
    expect(p.colors[0]).toBe("#0f3d5e");
    expect(p.colors).toContain("#e39b2d");
  });
  it("wybiera podstrony kontakt i o nas", () => {
    expect(pickSubpages(links(html, "https://kowalski.pl/"), "https://kowalski.pl/")).toEqual(["https://kowalski.pl/kontakt", "https://kowalski.pl/o-nas"]);
  });
  it("pomija biel, czerń i szarości w kolorach", () => {
    expect(brandColors(["#fff #000 #777777 #cccccc #1a73e8"], "")).toEqual(["#1a73e8"]);
  });
});

describe("wnioski", () => {
  it("bez formularza i telefonu daje problemy, najpierw najpoważniejsze", () => {
    const r: Omit<Report, "findings"> = {
      domain: "x.pl",
      checkedAt: 0,
      pageError: null,
      subpages: [],
      ai: { robotsTxt: true, blockedBots: ["GPTBot"], sitemap: false, llmsTxt: false },
      speed: { mobile: { strategy: "mobile", performance: 41, seo: 80, accessibility: 70, bestPractices: 90, lcpMs: 6200, cls: 0.1, tbtMs: 900, screenshot: null }, desktop: null, error: null },
      page: {
        url: "https://x.pl", finalUrl: "https://x.pl/", https: true, status: 200, ms: 300, bytes: 1000, title: "X", description: "", lang: "pl", h1: [], h2: [], viewport: true,
        canonical: "", ogImage: "", themeColor: "", logo: "", phones: [], emails: [], whatsapp: [], socials: [], forms: 0, images: 0, imagesNoAlt: 0, photos: [], jsonLd: [],
        generator: "", colors: [], text: "", words: 100,
      },
    };
    const f = buildFindings(r);
    expect(f[0].level).toBe("zle");
    const titles = f.map((x) => x.title);
    expect(titles).toContain("Strona ładuje się na telefonie bardzo wolno");
    expect(titles).toContain("Na stronie głównej nie ma formularza");
    expect(titles).toContain("Strona blokuje roboty AI");
    expect(f.find((x) => x.area === "szybkosc")!.text).toContain("6,2 s");
  });
});

describe("podpis webhooka Stripe", () => {
  it("przyjmuje poprawny i odrzuca zmieniony albo stary", () => {
    const secret = "whsec_test";
    const body = '{"id":"evt_1"}';
    const t = 1_700_000_000;
    const sig = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, secret, t + 10)).toBe(true);
    expect(verifyStripeSignature(body + " ", `t=${t},v1=${sig}`, secret, t + 10)).toBe(false);
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, secret, t + 1000)).toBe(false);
    expect(verifyStripeSignature(body, null, secret, t)).toBe(false);
  });
});

describe("zrzuty lubianych stron", () => {
  it("rozpoznaje JPG, PNG i WEBP po nagłówku, a inne pliki odrzuca", async () => {
    const { imageType } = await import("../lib/zrzuty");
    expect(imageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toBe("image/jpeg");
    expect(imageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toBe("image/png");
    expect(imageType(new TextEncoder().encode("RIFF\u0000\u0000\u0000\u0000WEBPVP8 "))).toBe("image/webp");
    expect(imageType(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
    expect(imageType(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
    expect(imageType(new Uint8Array([]))).toBeNull();
  });
});

describe("struktura strony", () => {
  it("czyta nagłówki H1-H3 po kolei, liczy puste i znajduje przeskoki", async () => {
    const { headingOutline, headingSkips } = await import("../lib/analiza/parse");
    const html = `<body><h1>Biuro <b>Kowalski</b></h1><script>"<h2>nie</h2>"</script><h3>Za wcześnie</h3><h2>Oferta</h2><h2> </h2><h3>Mieszkania</h3><h1><img alt="Logo firmy" src="l.png"></h1></body>`;
    const { outline, empty } = headingOutline(html);
    expect(outline.map((h) => `${h.level}:${h.text}`)).toEqual(["1:Biuro Kowalski", "3:Za wcześnie", "2:Oferta", "3:Mieszkania", "1:Logo firmy"]);
    expect(empty).toBe(1);
    expect(headingSkips(outline).map((s) => s.to.text)).toEqual(["Za wcześnie"]);
  });
  it("wybiera unikalne linki wewnętrzne bez kotwic i bez samej strony", async () => {
    const { internalLinks, links: all } = await import("../lib/analiza/parse");
    const html = `<a href="/">Start</a><a href="/oferta#top">Oferta</a><a href="https://www.x.pl/oferta">Oferta 2</a><a href="https://facebook.com/x">FB</a><a href="tel:600">Tel</a><a href="/kontakt?a=1">K</a>`;
    expect(internalLinks(all(html, "https://x.pl/"), "https://x.pl/").map((l) => l.href)).toEqual(["https://x.pl/oferta", "https://x.pl/kontakt?a=1"]);
  });
  it("rozpoznaje noindex, ikonę i liczbę linków wewnętrznych", () => {
    const p = parsePage(`<html><head><meta name="robots" content="noindex, follow"><link rel="shortcut icon" href="/f.ico"></head><body><a href="/a">A</a></body></html>`, "https://x.pl/");
    expect(p.noindex).toBe(true);
    expect(p.favicon).toBe(true);
    expect(p.internalLinks).toBe(1);
    expect(parsePage("<html><head></head><body></body></html>", "https://x.pl/").noindex).toBe(false);
  });
  it("ocenia znacznik canonical", async () => {
    const { canonicalProblem } = await import("../lib/analiza/findings");
    expect(canonicalProblem("", "https://x.pl/")).toBeNull();
    expect(canonicalProblem("https://www.x.pl/", "https://x.pl/")).toBeNull();
    expect(canonicalProblem("https://x.pl/index.php", "https://x.pl/")).toBeNull();
    expect(canonicalProblem("https://x.pl/blog/", "https://x.pl/")).toBe("inna-podstrona");
    expect(canonicalProblem("https://inna.pl/", "https://x.pl/")).toBe("inna-domena");
  });
  it("daje wnioski o noindex, linkach i nagłówkach", () => {
    const r: Omit<Report, "findings"> = {
      domain: "x.pl",
      checkedAt: 0,
      pageError: null,
      subpages: [{ url: "https://x.pl/kontakt", title: "X", text: "", description: "", h1: [] }],
      ai: { robotsTxt: true, blockedBots: [], sitemap: true, llmsTxt: true },
      speed: { mobile: null, desktop: null, error: null },
      links: { checked: 10, broken: [{ url: "https://x.pl/stara", status: 404, text: "Stara" }, { url: "https://x.pl/b", status: 410, text: "" }, { url: "https://x.pl/c", status: 500, text: "" }] },
      httpsRedirect: false,
      page: {
        url: "https://x.pl", finalUrl: "https://x.pl/", https: true, status: 200, ms: 300, bytes: 1000, title: "X", description: "Opis strony, który ma dobrą długość, żeby Google pokazał go w całości w wynikach wyszukiwania i zachęcił.",
        lang: "", h1: ["Biuro"], h2: [], viewport: true, canonical: "https://inna.pl/", ogImage: "", themeColor: "", logo: "", phones: ["+48 600 100 200"], emails: [], whatsapp: [], socials: [],
        forms: 1, images: 0, imagesNoAlt: 0, photos: [], jsonLd: [], generator: "", colors: [], text: "", words: 400,
        outline: [{ level: 1, text: "Biuro" }, { level: 3, text: "Usługi" }], emptyHeadings: 2, noindex: true, favicon: false, ogTitle: "", internalLinks: 10,
      },
    };
    const f = buildFindings(r);
    const by = (t: string) => f.find((x) => x.title === t);
    expect(by("Strona ma zakaz pokazywania w Google")?.level).toBe("zle");
    expect(by("Strona wskazuje Google inną domenę")?.level).toBe("zle");
    expect(by("Niedziałające linki na stronie")?.level).toBe("zle");
    expect(by("Niedziałające linki na stronie")?.text).toContain("/stara (błąd 404)");
    expect(by("Nagłówki nie idą po kolei")?.text).toContain("H1");
    expect(by("Brak śródtytułów (H2)")).toBeDefined();
    expect(by("Puste nagłówki")?.text).toContain("2 nagłówki");
    expect(by("Podstrony mają ten sam tytuł")).toBeDefined();
    expect(by("Podstrony bez głównego nagłówka")?.text).toContain("/kontakt");
    expect(by("Adres bez https nie przenosi na bezpieczną wersję")).toBeDefined();
    expect(by("Brak oznaczenia języka strony")).toBeDefined();
    expect(by("Brak ikony strony")).toBeDefined();
    expect(new Set(f.map((x) => x.title)).size).toBe(f.length);
  });
});

describe("przyczyny wolnego ładowania z PageSpeed", () => {
  it("bierze słabe audyty z oszczędnościami, od największej, bez metryk i informacyjnych", async () => {
    const { speedTips } = await import("../lib/analiza/pagespeed");
    const tips = speedTips({
      categories: { performance: { auditRefs: [{ id: "largest-contentful-paint", group: "metrics" }, { id: "render-blocking-insight", group: "insights" }, { id: "unused-javascript" }, { id: "image-delivery-insight", group: "insights" }, { id: "dom-size-insight", group: "insights" }, { id: "uses-long-cache-ttl" }] } },
      audits: {
        "largest-contentful-paint": { score: 0.1, numericValue: 6000 },
        "render-blocking-insight": { title: "Żądania blokujące renderowanie", score: 0, metricSavings: { FCP: 1200, LCP: 1200 } },
        "unused-javascript": { title: "Ogranicz nieużywany kod `JavaScript`", score: 0.3, details: { overallSavingsMs: 450, overallSavingsBytes: 210_000 } },
        "image-delivery-insight": { title: "Popraw wyświetlanie obrazów", score: 0.5, metricSavings: { LCP: 0 }, details: { overallSavingsBytes: 1_500_000 } },
        "dom-size-insight": { title: "Rozmiar DOM", score: null, scoreDisplayMode: "informative" },
        "uses-long-cache-ttl": { title: "Pamięć podręczna", score: 1, details: { overallSavingsBytes: 1000 } },
      },
    });
    expect(tips.map((t) => t.id)).toEqual(["image-delivery-insight", "render-blocking-insight", "unused-javascript"]);
    expect(tips[2].title).toBe("Ogranicz nieużywany kod JavaScript");
    expect(tips[1]).toMatchObject({ savingsMs: 1200, savingsBytes: null });
  });
});
