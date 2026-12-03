import { describe, expect, it } from "vitest";

import { siteReviewWhere, SITE_STAGE_FILTERS, SITE_VERDICT_FILTERS } from "@/lib/site-review";

describe("filtry przeglądu stron na liście firm", () => {
  it("bez filtrów nie zawęża listy", () => {
    expect(siteReviewWhere("", "")).toBe("true");
    expect(siteReviewWhere(undefined, undefined)).toBe("true");
  });

  it("jeszcze niesprawdzone to firmy bez wpisu w site_reviews", () => {
    expect(siteReviewWhere("brak", "")).toBe("sr.domain_id is null");
  });

  it("etap i ocena łączą się warunkiem i, skrót do najsłabszych obejmuje dwie grupy", () => {
    expect(siteReviewWhere("selected", "slabe")).toBe("sr.stage = 'selected' and sr.verdict in ('broken', 'replace')");
    expect(siteReviewWhere("", "improve")).toBe("sr.verdict = 'improve'");
  });

  it("wartości spoza słowników nie trafiają do zapytania", () => {
    expect(siteReviewWhere("x' or 1=1 --", "good'; drop table site_reviews; --")).toBe("true");
    expect(siteReviewWhere("constructor", "toString")).toBe("true");
  });

  it("każda opcja filtra ma etykietę bez długiego myślnika", () => {
    for (const label of [...Object.values(SITE_STAGE_FILTERS), ...Object.values(SITE_VERDICT_FILTERS)]) {
      expect(label).not.toMatch(/[—–]/);
    }
  });
});
