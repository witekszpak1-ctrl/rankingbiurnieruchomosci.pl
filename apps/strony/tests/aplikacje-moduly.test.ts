import { describe, expect, it } from "vitest";
import { APPS_CATALOG, APPS_STANDARD, CONFIG_INDUSTRIES, CONFIG_MODULES, chosenLabel, configText, pickPackage } from "../lib/aplikacje-moduly";

describe("konfigurator aplikacji", () => {
  it("dobiera pakiet z punktów: do 3 Start, do 6 Pro, do 12 Advanced, wyżej wycena indywidualna", () => {
    expect(pickPackage([])).toBe("start");
    expect(pickPackage(["oferty-ai", "kalkulator", "follow-up"])).toBe("start");
    expect(pickPackage(["oferty-ai", "rezerwacje"])).toBe("start");
    expect(pickPackage(["rezerwacje", "portal"])).toBe("pro");
    expect(pickPackage(["projekty", "telefon-ai"])).toBe("pro");
    expect(pickPackage(["projekty", "telefon-ai", "oferty-ai"])).toBe("advanced");
    expect(pickPackage(["projekty", "telefon-ai", "automatyzacja", "rezerwacje", "oferty-ai"])).toBe("advanced");
    expect(pickPackage(["projekty", "telefon-ai", "automatyzacja", "rezerwacje", "portal"])).toBe("enterprise");
    expect(pickPackage(["saas"])).toBe("enterprise");
    expect(pickPackage(["nie-ma-takiego"])).toBe("start");
  });
  it("branże: polecane moduły są z listy, do zapytania trafia tylko branża z listy", () => {
    const keys = CONFIG_MODULES.map((m) => m.key);
    for (const i of CONFIG_INDUSTRIES) for (const k of i.suggest) expect(keys).toContain(k);
    expect(CONFIG_INDUSTRIES.at(-1)?.key).toBe("inna");
    expect(configText([], (k) => k, "budownictwo")).toContain("Branża: Budownictwo i remonty");
    expect(configText([], (k) => k, "inna", "szkoła tańca")).toContain("Branża: inna (szkoła tańca)");
    expect(configText([], (k) => k, "<b>")).not.toContain("Branża");
  });
  it("odmienia liczbę wybranych modułów", () => {
    expect(chosenLabel(0)).toBe("Wybrano 0 modułów dodatkowych");
    expect(chosenLabel(1)).toBe("Wybrano 1 moduł dodatkowy");
    expect(chosenLabel(2)).toBe("Wybrano 2 moduły dodatkowe");
    expect(chosenLabel(5)).toBe("Wybrano 5 modułów dodatkowych");
    expect(chosenLabel(12)).toBe("Wybrano 12 modułów dodatkowych");
  });
  it("zapisuje do zapytania tylko moduły z listy", () => {
    const text = configText(["oferty-ai", "<script>"], (k) => k);
    expect(text).toContain("- Generator ofert AI (mały)");
    expect(text).not.toContain("script");
    expect(configText([], (k) => k)).toContain("sama baza");
  });
  it("treść od Witka: 10 rzeczy w standardzie, 5 grup po 6 modułów, 13 modułów w konfiguratorze, bez długich myślników", () => {
    expect(APPS_STANDARD.items).toHaveLength(10);
    expect(APPS_CATALOG.groups.map((g) => g.items.length)).toEqual([6, 6, 6, 6, 6]);
    expect(CONFIG_MODULES).toHaveLength(13);
    expect(JSON.stringify([APPS_STANDARD, APPS_CATALOG, CONFIG_MODULES])).not.toMatch(/[—–]/);
  });
});
