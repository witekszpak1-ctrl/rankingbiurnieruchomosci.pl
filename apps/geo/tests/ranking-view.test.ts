import { describe, expect, it } from "vitest";

import { firmLabel, groupByPhrase, mergeOwn, ownLabel, parseFilters, type AnswerRow } from "../lib/ranking-view";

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
    expect(ownLabel(own[0], 12)).toBe("rankingbiurnieruchomosci.pl: link 3. z 12");
    expect(ownLabel(own[1], 12)).toBe("rankinglecznic.pl: w treści, bez linku");
    expect(ownLabel({ domain: "rankingbiurnieruchomosci.pl", position: 2, url: "https://rankingbiurnieruchomosci.pl/biuro/alfa?utm_source=chatgpt.com" }, 5)).toBe(
      "rankingbiurnieruchomosci.pl/biuro/alfa: link 2. z 5",
    );
  });
});

describe("firmLabel", () => {
  it("zaznacza wizytówkę", () => {
    expect(firmLabel({ name: "Alfa", position: 2, card: 1 })).toBe("2. Alfa (wizytówka 1)");
    expect(firmLabel({ name: "Beta", position: 3, card: null })).toBe("3. Beta");
  });
});

describe("groupByPhrase", () => {
  const row = (promptId: string, platform: string): AnswerRow => ({
    promptId, platform, text: promptId, measurementId: `${promptId}-${platform}`, status: "done", error: null, sources: 0, own: [], firms: [],
  });

  it("grupuje po frazie i ustawia silniki w stałej kolejności", () => {
    const grouped = groupByPhrase([row("a", "bing_ai_mode"), row("b", "gemini"), row("a", "chatgpt")]);
    expect(grouped.map((p) => p.text)).toEqual(["a", "b"]);
    expect(grouped[0].answers.map((x) => x.platform)).toEqual(["chatgpt", "bing_ai_mode"]);
  });
});

describe("parseFilters", () => {
  it("odrzuca nieznane wartości", () => {
    expect(parseFilters({ portal: "x", dni: "99", strona: "-1" })).toEqual({ portal: "nieruchomosci", days: 7, search: "", page: 1 });
    expect(parseFilters({ portal: "oze", dni: "7", strona: "2", szukaj: " Gdynia " })).toEqual({ portal: "oze", days: 7, search: "Gdynia", page: 2 });
  });
});
