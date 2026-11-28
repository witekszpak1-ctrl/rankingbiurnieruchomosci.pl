import { describe, expect, it } from "vitest";

import {
  buildCityFirms, buildDomainsCount, buildDomainsList, buildDomainStateCounts, buildFirmsCount, buildFirmsList, buildOffersList, buildRunsList,
  buildSubmissionCounts, buildSubmissionList, DOMAIN_STATES, domainState, likePattern, listHref, pageCount, parseDomainFilters, parseFirmFilters,
  parseRunFilters, parseStatusFilter, PORTAL_PAGE_SIZE, portalAdminUrl, portalTabs,
} from "../lib/portal-detail";

describe("zakładki portalu", () => {
  it("wszystkie portale mają przegląd, firmy, domeny, miasta, przebiegi, zgłoszenia i ruch", () => {
    const keys = portalTabs("rachunkowe").map((t) => t.key);
    expect(keys).toEqual(["przeglad", "firmy", "domeny", "miasta", "przebiegi", "zgloszenia", "ruch"]);
    expect(portalTabs("rachunkowe")[1].path).toBe("/admin/portale/rachunkowe/firmy");
  });
  it("oferty tylko dla nieruchomości, ruch dla każdego portalu", () => {
    expect(portalTabs("nieruchomosci").map((t) => t.key)).toEqual(["przeglad", "firmy", "domeny", "miasta", "przebiegi", "zgloszenia", "oferty", "ruch"]);
    expect(portalTabs("oze").map((t) => t.key)).toContain("ruch");
    expect(portalTabs("oze").map((t) => t.key)).not.toContain("oferty");
  });
});

describe("odnośnik do panelu portalu", () => {
  it("dokleja /admin i ścieżkę, ucina ukośniki", () => {
    expect(portalAdminUrl("https://portal-rachunkowe-witek1.vercel.app/")).toBe("https://portal-rachunkowe-witek1.vercel.app/admin");
    expect(portalAdminUrl("https://x.pl", "/firms/abc")).toBe("https://x.pl/admin/firms/abc");
  });
  it("brak lub zły adres daje null", () => {
    expect(portalAdminUrl(null)).toBeNull();
    expect(portalAdminUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("filtry z adresu", () => {
  it("firmy: nieznany status i miasto z obcymi znakami są odrzucane", () => {
    expect(parseFirmFilters({ status: "published", miasto: "wroclaw", q: " Alfa ", strona: "3" })).toEqual({ status: "published", city: "wroclaw", q: "Alfa", page: 3 });
    expect(parseFirmFilters({ status: "x'; drop", miasto: "A B;", strona: "-4" })).toEqual({ status: "", city: "", q: "", page: 0 });
  });
  it("domeny: stan spoza listy jest pusty", () => {
    expect(parseDomainFilters({ stan: "odrzucona" }).state).toBe("odrzucona");
    expect(parseDomainFilters({ stan: "cokolwiek" }).state).toBe("");
  });
  it("przebiegi: domyślnie 7 dni, zakres z listy", () => {
    expect(parseRunFilters({})).toEqual({ stage: "", status: "", days: 7 });
    expect(parseRunFilters({ dni: "30", status: "failed", etap: "verify" })).toEqual({ stage: "verify", status: "failed", days: 30 });
    expect(parseRunFilters({ dni: "9999", status: "zly", etap: "A;B" })).toEqual({ stage: "", status: "", days: 7 });
  });
  it("status zgłoszeń tylko z dozwolonych", () => {
    expect(parseStatusFilter({ status: "done" }, ["new", "done"]).status).toBe("done");
    expect(parseStatusFilter({ status: "in_progress" }, ["new", "done"]).status).toBe("");
  });
  it("wzorzec LIKE traktuje % i _ jako zwykłe znaki", () => {
    expect(likePattern("50%_x")).toBe("%50\\%\\_x%");
  });
});

describe("zapytania są ograniczone do branży (slug jako $1) i parametryzowane", () => {
  const all = (slug: string) => [
    buildFirmsList(slug, parseFirmFilters({ status: "published", miasto: "wroclaw", q: "abc" })),
    buildFirmsCount(slug, parseFirmFilters({})),
    buildDomainsList(slug, parseDomainFilters({ stan: "do_weryfikacji", miasto: "Poznań", q: "x" })),
    buildDomainsCount(slug, parseDomainFilters({})),
    buildDomainStateCounts(slug),
    buildRunsList(slug, parseRunFilters({ etap: "search" })),
    buildSubmissionCounts("leads", slug), buildSubmissionCounts("claims", slug), buildSubmissionCounts("requests", slug),
    buildSubmissionList("leads", slug, "new"), buildSubmissionList("claims", slug, ""), buildSubmissionList("requests", slug, "done"),
    buildOffersList(slug), buildCityFirms(slug, "wroclaw"),
  ];
  it("slug trafia do parametrów, nie do tekstu SQL", () => {
    for (const q of all("rachunkowe")) {
      expect(q.params[0]).toBe("rachunkowe");
      expect(q.sql).not.toContain("rachunkowe");
      expect(q.sql).toMatch(/vertical[^\n]*= \$1|vertical, 'nieruchomosci'\) = \$1/);
    }
  });
  it("wartości filtrów idą parametrami", () => {
    const q = buildFirmsList("oze", parseFirmFilters({ status: "published", miasto: "wroclaw", q: "a%b", strona: "2" }));
    expect(q.params).toEqual(["oze", "published", "wroclaw", "%a\\%b%", PORTAL_PAGE_SIZE, 2 * PORTAL_PAGE_SIZE]);
    expect(q.sql).toContain("listing_status = $2");
    expect(q.sql).toContain("city_slug = $3");
    expect(q.sql).toContain("firm_name ilike $4");
    expect(q.sql).toContain("limit $5 offset $6");
  });
  it("przebiegi bez branży liczą się do nieruchomości", () => {
    const q = buildRunsList("nieruchomosci", { stage: "", status: "", days: 7 });
    expect(q.sql).toContain("coalesce(vertical, 'nieruchomosci') = $1");
  });
  it("zgłoszenia nie wybierają danych osobowych", () => {
    for (const kind of ["leads", "claims", "requests"] as const) {
      const sql = buildSubmissionList(kind, "x", "").sql;
      expect(sql).not.toMatch(/email|phone|telefon|\bname\b|message|\bnip\b/i);
    }
  });
  it("stany domen: wszystkie warunki są stałe i stan jest sprawdzany", () => {
    const f = parseDomainFilters({ stan: "x; drop table" });
    expect(buildDomainsList("oze", f).sql).not.toContain("drop");
    expect(Object.keys(DOMAIN_STATES)).toContain("do_weryfikacji");
    expect(buildDomainStateCounts("oze").sql).toContain('"do_weryfikacji"');
  });
});

describe("pomocnicze", () => {
  it("stan domeny jak w panelu katalogu", () => {
    expect(domainState({ verification_status: "verified", classification: "official" })).toBe("potwierdzona");
    expect(domainState({ verification_status: "candidate", classification: "official" })).toBe("biuro");
    expect(domainState({ verification_status: "candidate", classification: "unknown" })).toBe("czeka");
    expect(domainState({ verification_status: "rejected", classification: "directory" })).toBe("odrzucona");
  });
  it("liczba stron i adres listy", () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(101)).toBe(2);
    expect(listHref("/a", { status: "x", q: "", strona: 0 })).toBe("/a?status=x");
    expect(listHref("/a", { strona: 2 })).toBe("/a?strona=2");
  });
});
