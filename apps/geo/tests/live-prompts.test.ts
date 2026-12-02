import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { INDUSTRIES, libraryPrompts, LIVE_PLATFORMS, LOCATIVE, platformCacheKey } from "@/lib/live/prompts";
import { cacheKey } from "@/lib/measure";

/** Pytania analizy na żywo muszą być co do znaku takie jak w bibliotece robota (te same klucze pamięci podręcznej). */
const ROOT = path.resolve(__dirname, "../../..");

function yamlPrompts(slug: string): { intent: string; withLoc: string; without: string }[] {
  const text = readFileSync(path.join(ROOT, "packages/verticals", slug, "vertical.yaml"), "utf8");
  const block = text.split(/^geo_prompts:\s*$/m)[1] ?? "";
  return [...block.matchAll(/^\s+- \{intent: (\w+), with_loc: "([^"]+)", without: "([^"]+)"\}/gm)].map((m) => ({ intent: m[1], withLoc: m[2], without: m[3] }));
}

function yamlKeywords(slug: string): string[] {
  const text = readFileSync(path.join(ROOT, "packages/verticals", slug, "vertical.yaml"), "utf8");
  const block = text.split(/^keywords:\s*$/m)[1] ?? "";
  const out: string[] = [];
  for (const line of block.split("\n").slice(1)) {
    const m = /^\s+-\s+(.+?)\s*$/.exec(line);
    if (!m) break;
    out.push(m[1].replace(/^["']|["']$/g, ""));
  }
  return out;
}

describe("zgodność z pakietami branż", () => {
  it("wszystkie branże z pakietów są na liście", () => {
    const dirs = ["budowlane", "nieruchomosci", "oze", "przeprowadzki", "rachunkowe", "remonty", "warsztaty", "weterynarze"];
    expect(INDUSTRIES.map((i) => i.slug).sort()).toEqual(dirs);
  });
  for (const ind of INDUSTRIES) {
    it(`szablony i słowa kluczowe: ${ind.slug}`, () => {
      expect(ind.templates).toEqual(yamlPrompts(ind.slug));
      expect(ind.keywords).toEqual(yamlKeywords(ind.slug));
    });
  }
  it("miejscowniki jak w robocie", () => {
    const py = readFileSync(path.join(ROOT, "apps/worker/katalog_worker/geo_measure.py"), "utf8");
    const block = py.split("LOCATIVE = {")[1].split("}")[0];
    const map = Object.fromEntries([...block.matchAll(/"([^"]+)": "([^"]+)"/g)].map((m) => [m[1], m[2]]));
    expect(LOCATIVE).toEqual(map);
  });
});

describe("pytania biblioteki", () => {
  it("duże miasto z miejscownikiem, małe bez przyimka", () => {
    const re = INDUSTRIES.find((i) => i.slug === "nieruchomosci")!;
    expect(libraryPrompts(re, "Kraków").map((p) => p.text)).toEqual([
      "jakie biuro nieruchomości polecacie w Krakowie",
      "najlepsze biuro nieruchomości Kraków",
      "ile kosztuje pośrednik nieruchomości w Krakowie",
      "które biuro nieruchomości w Krakowie ma najlepsze opinie",
    ]);
    expect(libraryPrompts(re, "Nowy Targ")[0].text).toBe("polecane biuro nieruchomości Nowy Targ");
  });
  it("klucz pamięci podręcznej jak w robocie (Claude z modelem, reszta bez)", () => {
    const claude = LIVE_PLATFORMS.find((p) => p.name === "claude")!;
    const gemini = LIVE_PLATFORMS.find((p) => p.name === "gemini")!;
    expect(platformCacheKey("pytanie", claude)).toBe(cacheKey({ promptText: "pytanie", platform: "claude", model: "claude-haiku-5-5", mode: "api", webSearch: true, location: "Poland", language: "pl" }));
    expect(platformCacheKey("pytanie", gemini)).toBe(cacheKey({ promptText: "pytanie", platform: "gemini", model: null, mode: "ui", webSearch: true, location: "Poland", language: "pl" }));
  });
});
