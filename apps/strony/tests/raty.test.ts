import { describe, expect, it } from "vitest";
import { PLANS, planAmount, RATY, totalInstallments } from "../lib/landing";
import { installmentsEnd } from "../lib/stripe";

describe("raty", () => {
  it("12 × 249 zł, razem 2 988 zł, bez słowa abonament", () => {
    expect(RATY).toBe(12);
    expect(totalInstallments(PLANS[0])).toBe(2988);
    expect(planAmount(PLANS[0], "abonament")).toBe("12 × 249 zł na raty");
    expect(planAmount(PLANS[0], "jednorazowo")).toMatch(/^1\s?999 zł jednorazowo$/);
  });
  it("koniec rat po 12. racie, przed 13. fakturą", () => {
    const start = Date.UTC(2026, 0, 31) / 1000;
    const end = installmentsEnd(start);
    const twelfth = Date.UTC(2026, 11, 1) / 1000; // ok. 11 miesięcy po starcie
    const thirteenth = Date.UTC(2027, 0, 31) / 1000;
    expect(end).toBeGreaterThan(twelfth);
    expect(end).toBeLessThan(thirteenth);
  });
});
