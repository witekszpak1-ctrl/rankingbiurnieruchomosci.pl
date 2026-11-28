import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { nieruchomosci } from "../portals/nieruchomosci";
import { rachunkowe } from "../portals/rachunkowe";
import { brandScope, domainScope, isDefaultVertical, leadScope, listingScope, requestScope, runScope } from "../lib/admin-scope";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.doUnmock("../lib/db");
});

describe("fragmenty SQL zakresu panelu", () => {
  it("nieruchomości: domeny i przebiegi z pustą branżą też należą do portalu", () => {
    expect(isDefaultVertical(nieruchomosci)).toBe(true);
    expect(domainScope("d", nieruchomosci)).toBe(
      "(d.vertical_id = (select id from verticals where slug = 'nieruchomosci') or d.vertical_id is null)",
    );
    expect(runScope("r", nieruchomosci)).toContain("r.vertical_id is null");
  });

  it("inna branża: tylko jej wiersze, bez pustej branży", () => {
    expect(isDefaultVertical(rachunkowe)).toBe(false);
    expect(domainScope("d", rachunkowe)).toBe("(d.vertical_id = (select id from verticals where slug = 'rachunkowe'))");
    expect(runScope("r", rachunkowe)).not.toContain("is null");
    expect(listingScope("l", rachunkowe)).toBe("l.vertical_id = (select id from verticals where slug = 'rachunkowe')");
    expect(brandScope("b.id", rachunkowe)).toContain("slug = 'rachunkowe'");
  });

  it("zgłoszenia: wpis lub marka w branży; sieroty tylko w nieruchomościach", () => {
    expect(leadScope("le", rachunkowe)).toContain("slug = 'rachunkowe'");
    expect(leadScope("le", rachunkowe)).not.toContain("is null");
    expect(leadScope("le", nieruchomosci)).toContain("le.brand_id is null and le.listing_id is null");
  });

  it("wiadomości od firm: po NIP; bez NIP tylko w nieruchomościach", () => {
    expect(requestScope("r", rachunkowe)).toContain("r.nip is not null");
    expect(requestScope("r", rachunkowe)).not.toContain("r.nip is null");
    expect(requestScope("r", nieruchomosci)).toContain("r.nip is null");
  });
});

/** Każde zapytanie panelu musi zawierać filtr branży (inaczej portal pokazałby cudze dane). */
describe("zapytania panelu są ograniczone do branży portalu", () => {
  let sql: string[];

  beforeEach(() => {
    sql = [];
    vi.resetModules();
    vi.doMock("../lib/db", () => ({
      query: async (text: string) => {
        sql.push(text);
        return [];
      },
    }));
  });

  async function runAll() {
    const data = await import("../lib/admin-data");
    const cities = await import("../lib/admin-cities");
    const sites = await import("../lib/admin-sites");
    const offers = await import("../lib/admin-offers");
    const claims = await import("../lib/claims");
    const leads = await import("../lib/leads");
    const requests = await import("../lib/requests");
    const automat = await import("../lib/automat");
    const report = await import("../lib/automat-report");
    const health = await import("../lib/health-alerts");
    const calls: [string, () => Promise<unknown>][] = [
      ["listRuns", () => data.listRuns()],
      ["searchYield", () => data.searchYield()],
      ["getDashboard", () => data.getDashboard()],
      ["countFirms", () => data.countFirms({})],
      ["listFirms", () => data.listFirms({})],
      ["listAdminCities", () => data.listAdminCities()],
      ["getFirm", () => data.getFirm("00000000-0000-0000-0000-000000000000")],
      ["listReviewQueue", () => data.listReviewQueue()],
      ["listAdminCitiesWithProgress", () => cities.listAdminCitiesWithProgress()],
      ["listSites", () => sites.listSites({ state: "", city: "", q: "", page: 0 })],
      ["siteCities", () => sites.siteCities()],
      ["listSearches", () => sites.listSearches("", 0)],
      ["listOfferFirms", () => offers.listOfferFirms()],
      ["listAdminOffers", () => offers.listAdminOffers()],
      ["listClaims", () => claims.listClaims("")],
      ["countNewClaims", () => claims.countNewClaims()],
      ["listLeads", () => leads.listLeads("")],
      ["countNewLeads", () => leads.countNewLeads()],
      ["listRequests", () => requests.listRequests("")],
      ["countNewRequests", () => requests.countNewRequests()],
      ["getAutomatStatus", () => automat.getAutomatStatus()],
      ["dailyTotals", () => report.dailyTotals("2026-01-01", "2026-01-02")],
      ["dayDetail", () => report.dayDetail("2026-01-01")],
      ["runsOfDay", () => report.runsOfDay("2026-01-01")],
      ["getHealthAlerts", () => health.getHealthAlerts()],
    ];
    const missing: string[] = [];
    for (const [name, call] of calls) {
      sql = [];
      await call();
      expect(sql.length, name).toBeGreaterThan(0);
      // getFirm zaczyna od wpisu w branży; kolejne zapytania dotyczą już znalezionej marki (nie ma jej w pustym wyniku).
      if (!sql.some((q) => q.includes("verticals where slug = '"))) missing.push(name);
    }
    return missing;
  }

  it("portal nieruchomości", async () => {
    vi.stubEnv("PORTAL", "");
    // Lista miast do filtra w nieruchomościach to wszystkie miasta (jak dotąd), więc nie ma filtra branży.
    expect(await runAll()).toEqual(["listAdminCities"]);
  });

  it.each(["rachunkowe", "oze", "weterynarze"])("portal %s", async (slug) => {
    vi.stubEnv("PORTAL", slug);
    expect(await runAll()).toEqual([]);
    expect(sql.join("\n")).not.toContain("slug = 'nieruchomosci'");
  });
});
