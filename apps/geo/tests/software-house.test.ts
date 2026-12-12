import { describe, expect, it } from "vitest";

import { filterKeywords, formatPct, groupTotals, monthAxis, monthChanges, parseShFilters, serpLeaders, shHref, yearGrowth, type ShData } from "@/lib/software-house";

const months = (vals: number[]) => vals.map((v, i) => ({ m: `2026-${String(i + 1).padStart(2, "0")}`, v }));
const data: ShData = {
  checked_at: "2026-12-12T00:00:00Z", source: "test", cost_usd: 0, groups: ["CRM", "Strony"], notes: [],
  keywords: [
    { keyword: "system crm", group: "CRM", volume: 100, difficulty: 40, cpc_usd: 3, competition: null, intent: null, months: months([100, 100, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190]) },
    { keyword: "strony internetowe łódź", group: "Strony", volume: 50, difficulty: null, cpc_usd: null, competition: null, intent: null, months: months([80, 80, 80, 70, 60, 50, 50, 40, 40, 40, 40, 40]) },
    { keyword: "crm ai", group: "CRM", volume: 10, difficulty: 5, cpc_usd: null, competition: null, intent: null, months: months([0, 0, 0, 0, 0, 0, 0, 10, 20, 30, 30, 30]) },
  ],
  competitors: [],
  serp: [
    { keyword: "a", results: [{ pos: 1, domain: "x.pl", title: "" }, { pos: 2, domain: "y.pl", title: "" }, { pos: 5, domain: "x.pl", title: "" }] },
    { keyword: "b", results: [{ pos: 3, domain: "x.pl", title: "" }] },
  ],
};

describe("software house", () => {
  it("liczy zmianę w roku i rodzaj trendu", () => {
    expect(yearGrowth([100, 100, 100, 1, 1, 1, 1, 1, 1, 150, 150, 150])).toEqual({ pct: 0.5, kind: "rosnie" });
    expect(yearGrowth([100, 100, 100, 80, 80, 80]).kind).toBe("spada");
    expect(yearGrowth([0, 0, 0, 5, 5, 5]).kind).toBe("nowa");
    expect(yearGrowth([1, 2]).pct).toBeNull();
    expect(formatPct(0.5)).toBe("+50%");
    expect(formatPct(-0.204)).toBe("-20%");
  });
  it("zmiany miesiąc do miesiąca", () => {
    expect(monthChanges([0, 10, 15, 0])).toEqual([null, null, 0.5, -1]);
  });
  it("sumuje grupy po miesiącach", () => {
    const axis = monthAxis(data);
    const g = groupTotals(data, axis);
    expect(g.map((x) => x.group)).toEqual(["Wszystkie", "CRM", "Strony"]);
    expect(g[1].months[11]).toBe(220);
    expect(g[0].volume).toBe(160);
  });
  it("filtruje i sortuje frazy", () => {
    const axis = monthAxis(data);
    const f = parseShFilters({ sort: "wzrost" }, ["Wszystkie", "CRM", "Strony"]);
    expect(filterKeywords(data, axis, f).map((r) => r.keyword)).toEqual(["crm ai", "system crm", "strony internetowe łódź"]);
    const down = parseShFilters({ trend: "spada", szukaj: "lodz" }, ["Wszystkie"]);
    expect(filterKeywords(data, axis, down).map((r) => r.keyword)).toEqual(["strony internetowe łódź"]);
    expect(parseShFilters({ grupa: "Nie ma" }, ["Wszystkie"]).group).toBe("Wszystkie");
    expect(shHref(f, { group: "CRM" })).toBe("/admin/seo/software-house?grupa=CRM&sort=wzrost");
  });
  it("liderzy Google liczą domenę raz na frazę", () => {
    expect(serpLeaders(data.serp)[0]).toMatchObject({ domain: "x.pl", count: 2, avgPos: 2 });
  });
});
