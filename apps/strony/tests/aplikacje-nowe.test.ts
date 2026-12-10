import { describe, expect, it } from "vitest";
import { APPS_ANSWER, APPS_PRICE_CARDS, APPS_PRICING_NEW, APPS_STATS, APPS_STEPS_NEW, APPS_VS_NEW, monthlyAmount } from "../lib/aplikacje-nowe";
import { WORKS } from "../lib/realizacje";

describe("nowa /aplikacje", () => {
  it("opłata miesięczna = cena + 20% w 12 częściach", () => {
    expect(monthlyAmount(10000)).toBe(1000);
    expect(APPS_PRICE_CARDS.map((p) => p.monthly)).toEqual(["1 000 zł", "2 000 zł", "3 000 zł"]);
    expect(APPS_PRICING_NEW.installments).toBe("Możesz też zapłacić w 12 miesięcznych opłatach: 12 x 1 000 zł, 12 x 2 000 zł albo 12 x 3 000 zł.");
    expect(APPS_PRICING_NEW.above).toBe("Powyżej 30 000 zł wycena indywidualna.");
  });
  it("liczby i krótka odpowiedź wynikają z cennika", () => {
    expect(APPS_STATS[2].value).toBe("10-30 tys. zł");
    expect(APPS_ANSWER).toContain("10 000, 20 000 albo 30 000 zł");
  });
  it("nowe sekcje nie mówią o kodzie na własność ani nie mają długich myślników", () => {
    const all = JSON.stringify([APPS_STEPS_NEW, APPS_VS_NEW, APPS_PRICING_NEW, APPS_ANSWER, WORKS]);
    expect(all).not.toMatch(/kod/i);
    expect(all).not.toMatch(/[—–]/);
  });
  it("zrzuty systemów mają etykietę danych przykładowych", () => {
    for (const w of WORKS.filter((x) => x.group === "aplikacje")) expect(w.badge).toBe("dane przykładowe");
  });
});
