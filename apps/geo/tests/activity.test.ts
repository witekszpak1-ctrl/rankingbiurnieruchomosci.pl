import { describe, expect, it } from "vitest";

import { bucketLabel, parseActivityFilters, skipCategory } from "@/lib/activity";

describe("strona Harmonogram", () => {
  it("filtry: tylko bezpieczne slugi, domyślnie godziny", () => {
    expect(parseActivityFilters({})).toEqual({ portal: "", unit: "hour" });
    expect(parseActivityFilters({ portal: "oze", widok: "dni" })).toEqual({ portal: "oze", unit: "day" });
    expect(parseActivityFilters({ portal: "x'; drop", widok: "cos" })).toEqual({ portal: "", unit: "hour" });
    expect(parseActivityFilters({ portal: ["a", "b"] })).toEqual({ portal: "", unit: "hour" });
  });
  it("powody pominięcia w grupach", () => {
    expect(skipCategory("skipped", "Hurtownia sprzętu fotowoltaicznego bez usług montażu")).toBe("Hurtownia, sklep albo producent");
    expect(skipCategory("skipped", "porównywarka ofert prądu (portal), nie firma instalacyjna")).toBe("Portal, katalog albo blog");
    expect(skipCategory("skipped", "strona to blog informacyjny, brak faktów o ofercie firmy")).toBe("Portal, katalog albo blog");
    expect(skipCategory("skipped", "Brak faktów o ofercie firmy w paczce (tylko rejestr i adres)")).toBe("Za mało informacji o ofercie");
    expect(skipCategory("skipped", "urząd gminy z programem dotacji")).toBe("Urząd, szkoła albo organizacja");
    expect(skipCategory("skipped", "biuro projektowe, głównie energetyka wodna")).toBe("Inna branża albo inny powód");
    expect(skipCategory("skipped", "deweloper (osiedle domów), nie biuro nieruchomości")).toBe("Deweloper");
    expect(skipCategory("skipped", "zarządca wspólnot mieszkaniowych, bez sprzedaży i wynajmu")).toBe("Zarządca albo wynajem własnych obiektów");
    expect(skipCategory("skipped", "serwis urzedu miasta z przetargami")).toBe("Urząd, szkoła albo organizacja");
    expect(skipCategory("stale_bundle", "cokolwiek")).toBe("Odrzucone przez kontrolę jakości");
  });
  it("opisy okresów", () => {
    expect(bucketLabel("2026-11-30 01:00")).toBe("30.11, 01:00");
    expect(bucketLabel("2026-11-30")).toBe("30.11 (pon.)");
  });
});
