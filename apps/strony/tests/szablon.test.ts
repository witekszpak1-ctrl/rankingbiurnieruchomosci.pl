import { describe, expect, it } from "vitest";
import { crmTemplate, shopLeftovers } from "../lib/analiza/parse";

describe("ślady przestarzałej strony", () => {
  it("rozpoznaje szablon Asari", () => {
    expect(crmTemplate('<link href="/wp-content/themes/asaritemplate5/style.css">')).toBe("Asari");
    expect(crmTemplate("<div>zwykła strona</div>")).toBe("");
  });
  it("łapie koszyk na stronie biura", () => {
    expect(shopLeftovers('<a href="https://abc.pl/koszyk/">Koszyk</a><a href="/zamowienie/">Zamówienie</a>')).toBe(true);
    expect(shopLeftovers('<a href="/kontakt/">Kontakt</a>')).toBe(false);
  });
});
