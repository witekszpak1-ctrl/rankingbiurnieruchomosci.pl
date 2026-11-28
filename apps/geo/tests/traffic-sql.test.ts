import { describe, expect, it } from "vitest";

import { botPagesSql, humanPagesSql, isUndefinedColumn, parsePortalFilter, referrersSql, trafficByPortalSql, trafficDailySql } from "@/lib/traffic-sql";

const KNOWN = ["nieruchomosci", "weterynarze", "oze"];

describe("parsePortalFilter", () => {
  it("znany slug przechodzi, brak i nieznany to wszystkie portale", () => {
    expect(parsePortalFilter({ portal: "weterynarze" }, KNOWN)).toBe("weterynarze");
    expect(parsePortalFilter({ portal: " OZE " }, KNOWN)).toBe("oze");
    expect(parsePortalFilter({}, KNOWN)).toBeNull();
    expect(parsePortalFilter({ portal: "nie-ma" }, KNOWN)).toBeNull();
    expect(parsePortalFilter({ portal: ["oze", "x"] }, KNOWN)).toBeNull();
    expect(parsePortalFilter({ portal: "x'; drop table geo.users;--" }, KNOWN)).toBeNull();
  });
});

describe("zapytania o ruch", () => {
  it("bez portalu: brak filtra, wszystkie portale razem", () => {
    for (const q of [trafficDailySql(30, null), referrersSql(15, null), botPagesSql(null), humanPagesSql(15, null)]) {
      expect(q.sql).not.toMatch(/portal\s*=/);
      expect(q.params).not.toContain("weterynarze");
    }
  });
  it("z portalem: slug tylko parametrem, nigdy w tekście zapytania", () => {
    const qs = [trafficDailySql(30, "weterynarze"), referrersSql(15, "weterynarze"), botPagesSql("weterynarze"), humanPagesSql(15, "weterynarze")];
    for (const q of qs) {
      expect(q.sql).toMatch(/portal = \$\d/);
      expect(q.sql).not.toContain("weterynarze");
      expect(q.params).toContain("weterynarze");
    }
    expect(trafficDailySql(30, "oze").params).toEqual([30, "oze"]);
    expect(referrersSql(15, "oze").params).toEqual([15, "oze"]);
    expect(botPagesSql("oze").params).toEqual(["oze"]);
  });
  it("sumuje wiersze portali przy widoku zbiorczym", () => {
    expect(referrersSql(5, null).sql).toContain("sum(views)");
    expect(botPagesSql(null).sql).toContain("group by bot, path");
  });
  it("podział per portal pogrupowany po portalu", () => {
    expect(trafficByPortalSql().sql).toContain("group by portal");
  });
});

describe("isUndefinedColumn", () => {
  it("rozpoznaje kod 42703 i nic poza nim", () => {
    expect(isUndefinedColumn({ code: "42703" })).toBe(true);
    expect(isUndefinedColumn({ code: "42P01" })).toBe(false);
    expect(isUndefinedColumn(new Error("x"))).toBe(false);
    expect(isUndefinedColumn(null)).toBe(false);
  });
});
