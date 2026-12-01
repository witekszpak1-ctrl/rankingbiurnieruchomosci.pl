import { describe, expect, it } from "vitest";

import {
  PHRASE_USD, filtersHref, firmKey, generalMatrix, groupByPhrase, isHit, mergeFirms, mergeOwn, monthlyUsd, ownPage, ownPlace, parseFilters, validatePhrase,
  type AnswerRow,
} from "../lib/ranking-view";
import { dayLines, providerTotals, runwayDays } from "../lib/usage";

const row = (promptId: string, platform: string, over: Partial<AnswerRow> = {}): AnswerRow => ({
  promptId, platform, text: promptId, industry: "nieruchomosci", kind: "miasto", measurementId: `${promptId}-${platform}`, status: "done",
  error: null, sources: 0, own: [], firms: [], ...over,
});

describe("mergeOwn", () => {
  it("bierze najwcześniejszy link domeny i dokłada domeny napisane w treści", () => {
    const own = mergeOwn(
      [{ domain: "rankingbiurnieruchomosci.pl", position: 5 }, { domain: "rankingbiurnieruchomosci.pl", position: 3 }],
      ["rankingbiurnieruchomosci.pl", "rankinglecznic.pl"],
    );
    expect(own).toEqual([
      { domain: "rankingbiurnieruchomosci.pl", position: 3 },
      { domain: "rankinglecznic.pl", position: null },
    ]);
    expect(ownPlace(own[0], 12)).toBe("link 3 z 12");
    expect(ownPlace(own[1], 12)).toBe("w treści, bez linku");
    expect(ownPage({ domain: "rankingbiurnieruchomosci.pl", position: 2, url: "https://rankingbiurnieruchomosci.pl/biuro/alfa?utm_source=chatgpt.com" })).toBe(
      "rankingbiurnieruchomosci.pl/biuro/alfa",
    );
  });
});

describe("mergeFirms", () => {
  it("łączy powtórzenia tej samej firmy", () => {
    expect(firmKey("MERKURY Biuro Nieruchomości")).toBe(firmKey("Merkury Nieruchomości"));
    expect(firmKey("NIERUCHOMOŚCI.EXPERT")).toBe("expert");
    expect(firmKey("Biuro Nieruchomości")).toBe("biuro nieruchomości");
    const merged = mergeFirms([
      { name: "Merkury Nieruchomości", position: 2 },
      { name: "MERKURY Biuro Nieruchomości", position: 3, verified: true },
      { name: "Evesta", position: 1 },
    ]);
    expect(merged.map((f) => [f.name, f.position, Boolean(f.verified)])).toEqual([["Evesta", 1, false], ["Merkury Nieruchomości", 2, true]]);
  });
});

describe("groupByPhrase i isHit", () => {
  it("grupuje po frazie w kolejności wejścia, silniki w stałej kolejności", () => {
    const grouped = groupByPhrase([row("b", "gemini"), row("a", "bing_ai_mode"), row("a", "chatgpt")]);
    expect(grouped.map((p) => p.text)).toEqual(["b", "a"]);
    expect(grouped[1].answers.map((x) => x.platform)).toEqual(["chatgpt", "bing_ai_mode"]);
  });

  it("liczy trafienie według wybranego widoku", () => {
    const firm = row("a", "chatgpt", { firms: [{ name: "Alfa", position: 1 }] });
    expect(isHit(firm, "nasze")).toBe(true);
    expect(isHit(firm, "strona")).toBe(false);
    expect(isHit(firm, "firmy")).toBe(true);
    expect(isHit(row("a", "chatgpt"), "nasze")).toBe(false);
    expect(isHit(row("a", "chatgpt"), "wszystkie")).toBe(true);
    expect(isHit({ ...firm, status: "failed" }, "wszystkie")).toBe(false);
  });
});

describe("generalMatrix", () => {
  it("ma wiersz dla każdej frazy, także niezmierzonej", () => {
    const rows = generalMatrix(
      [{ industry: "nieruchomosci", template: "ranking biur nieruchomości" }, { industry: "nieruchomosci", template: "biura nieruchomości" }],
      [row("x", "chatgpt", { text: "ranking biur nieruchomości", kind: "ogolna" }), row("y", "chatgpt", { text: "obca", kind: "ogolna" })],
    );
    expect(rows.map((r) => [r.text, Object.keys(r.cells)])).toEqual([["ranking biur nieruchomości", ["chatgpt"]], ["biura nieruchomości", []]]);
  });
});

describe("parseFilters i filtersHref", () => {
  it("odrzuca nieznane wartości", () => {
    expect(parseFilters({ portal: "x", dni: "99", strona: "-1", silnik: "ask", rodzaj: "toString", pokaz: "x" })).toEqual({
      portal: "nieruchomosci", engine: "", days: 7, kind: "", show: "nasze", search: "", page: 1,
    });
    const f = parseFilters({ portal: "wszystkie", dni: "14", strona: "2", szukaj: " Gdynia ", silnik: "chatgpt", rodzaj: "miasto", pokaz: "firmy" });
    expect(f).toEqual({ portal: "wszystkie", engine: "chatgpt", days: 14, kind: "miasto", show: "firmy", search: "Gdynia", page: 2 });
    expect(filtersHref(f, { page: 1 })).toBe("/admin/widocznosc?portal=wszystkie&silnik=chatgpt&dni=14&rodzaj=miasto&pokaz=firmy&szukaj=Gdynia");
    expect(filtersHref(parseFilters({}))).toBe("/admin/widocznosc");
  });
});

describe("validatePhrase", () => {
  const base = { industry: "nieruchomosci", everyDays: "7" };
  it("pilnuje miejsca na miasto i województwo", () => {
    expect(validatePhrase({ ...base, kind: "miasto", template: "  najlepsze biuro   {miasto} " })).toEqual({
      ok: true, value: { industry: "nieruchomosci", kind: "miasto", template: "najlepsze biuro {miasto}", everyDays: 7 },
    });
    const region = validatePhrase({ ...base, kind: "wojewodztwo", template: "biuro {wojewodztwo}" });
    expect(region.ok && region.value.template).toBe("biuro {województwo}");
    for (const template of ["biuro nieruchomości", "{miasto} i {miasto}", "biuro {województwo}", "biuro {miasto"]) {
      expect(validatePhrase({ ...base, kind: "miasto", template }).ok).toBe(false);
    }
    expect(validatePhrase({ ...base, kind: "ogolna", template: "ranking {miasto}" }).ok).toBe(false);
  });

  it("odrzuca nieznany portal, rodzaj, częstotliwość i za krótką frazę", () => {
    expect(validatePhrase({ ...base, industry: "x", kind: "ogolna", template: "ranking" }).ok).toBe(false);
    expect(validatePhrase({ ...base, kind: "x", template: "ranking" }).ok).toBe(false);
    expect(validatePhrase({ ...base, kind: "ogolna", template: "ab" }).ok).toBe(false);
    expect(validatePhrase({ ...base, everyDays: "2", kind: "ogolna", template: "ranking" }).ok).toBe(false);
  });

  it("szacuje koszt miesięczny", () => {
    expect(monthlyUsd("ogolna", 1, 100)).toBeCloseTo(30 * PHRASE_USD);
    expect(monthlyUsd("wojewodztwo", 30, 100)).toBeCloseTo(16 * PHRASE_USD);
    expect(monthlyUsd("miasto", 7, 70)).toBeCloseTo(300 * PHRASE_USD);
  });
});

describe("zużycie", () => {
  const rows = [
    { day: "2026-12-01", provider: "dataforseo", calls: 900, failed: 3, usd: 1.08 },
    { day: "2026-11-20", provider: "dataforseo", calls: 10, failed: 0, usd: 0.012 },
    { day: "2026-12-01", provider: "anthropic", calls: 1030, failed: 0, usd: 12.4 },
  ];

  it("sumuje dostawcę i ostatnie 7 dni", () => {
    const t = providerTotals(rows, "dataforseo", "2026-11-25");
    expect([t.calls, t.failed]).toEqual([910, 3]);
    expect(t.usd).toBeCloseTo(1.092);
    expect(t.usd7).toBeCloseTo(1.08);
  });

  it("liczy, na ile starczy saldo", () => {
    expect(runwayDays(14, 7)).toBe(14);
    expect(runwayDays(-0.08, 1)).toBe(0);
    expect(runwayDays(10, 0)).toBeNull();
  });

  it("składa wiersze dzień po dniu", () => {
    const lines = dayLines(rows, [{ day: "2026-12-01", used: 5000 }, { day: "2026-11-30", used: 4000 }]);
    expect(lines.map((d) => d.day)).toEqual(["2026-12-01", "2026-11-30", "2026-11-20"]);
    expect(lines[0]).toMatchObject({ chatgpt: { calls: 900 }, claude: { calls: 1030 }, liteAll: 5000, failed: 3 });
    expect(lines[1]).toMatchObject({ liteAll: 4000, liteAi: 0 });
  });
});
