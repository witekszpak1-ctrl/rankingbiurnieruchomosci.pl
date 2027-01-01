import { describe, expect, it } from "vitest";

import { auditLabel, cleanPrompt, isCityAction, isFirmAction, slugify } from "@/lib/portal-zarzadzanie";

describe("zarządzanie portalami", () => {
  it("adres firmy i miasta bez polskich znaków", () => {
    expect(slugify("Łódź Śródmieście & Żółw")).toBe("lodz-srodmiescie-zolw");
    expect(slugify("***")).toBe("");
  });
  it("przyjmuje tylko znane decyzje", () => {
    expect(isFirmAction("publish")).toBe(true);
    expect(isFirmAction("toString")).toBe(false);
    expect(isCityAction("deep")).toBe(true);
    expect(isCityAction("add")).toBe(false);
  });
  it("prompt bez długich myślników i z jednym rodzajem końca linii", () => {
    expect(cleanPrompt(" a\r\nb \u2014 c ")).toBe("a\nb - c");
  });
  it("nieznana zmiana pokazuje swoją nazwę", () => {
    expect(auditLabel("listing.publish")).toBe("dodanie firmy do katalogu");
    expect(auditLabel("xyz")).toBe("xyz");
  });
});
