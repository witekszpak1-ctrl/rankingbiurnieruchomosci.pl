import { describe, expect, it } from "vitest";
import { parseDesign } from "../lib/analiza/wyglad-ai";

describe("ocena wyglądu z AI", () => {
  it("czyta JSON z odpowiedzi", () => {
    const d = parseDesign('Oto ocena: {"score": 2, "reasons": ["Gotowy szablon — taki jak u innych", "Mało zdjęć"]}');
    expect(d?.score).toBe(2);
    expect(d?.reasons[0]).toBe("Gotowy szablon - taki jak u innych");
  });
  it("odrzuca złą ocenę", () => {
    expect(parseDesign('{"score": 9}')).toBeNull();
    expect(parseDesign("brak")).toBeNull();
  });
});
