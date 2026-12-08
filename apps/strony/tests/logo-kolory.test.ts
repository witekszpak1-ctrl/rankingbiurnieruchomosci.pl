import { describe, expect, it } from "vitest";
import { colorsFromPixels } from "../lib/logo-kolory";

function img(w: number, h: number, fill: (x: number, y: number) => [number, number, number, number]) {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(fill(x, y), (y * w + x) * 4);
  return px;
}

describe("kolory z logo", () => {
  it("czarne tło i czerwony znak", () => {
    const px = img(40, 20, (x, y) => (x > 4 && x < 14 && y > 4 && y < 15 ? [225, 6, 19, 255] : [5, 5, 5, 255]));
    expect(colorsFromPixels(px, 40, 20)).toEqual({ bg: "#050505", brand: "#e10613" });
  });
  it("przezroczyste logo bez koloru marki", () => {
    const px = img(20, 20, (x, y) => (x > 5 && x < 15 && y > 5 && y < 15 ? [20, 20, 20, 255] : [0, 0, 0, 0]));
    expect(colorsFromPixels(px, 20, 20)).toEqual({ bg: null, brand: null });
  });
});
