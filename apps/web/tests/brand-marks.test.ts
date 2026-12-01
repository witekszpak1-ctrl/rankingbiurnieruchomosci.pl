import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { PORTALS } from "@/lib/portal";
import { appleIconSvg, brandMark, iconSvg } from "@/lib/brand-marks";

const brandDir = path.join(__dirname, "..", "brand");
const FILES = ["icon.svg", "apple-icon.png", "favicon.ico", "icon-192.png", "icon-512.png"];

describe("znaki portali", () => {
  it("każdy portal ma komplet plików marki, a portale poza nieruchomościami mają własny znak", () => {
    for (const slug of Object.keys(PORTALS)) {
      for (const f of FILES) expect(existsSync(path.join(brandDir, slug, f)), `${slug}/${f}`).toBe(true);
      if (slug !== "nieruchomosci") expect(brandMark(slug), slug).not.toBeNull();
    }
    expect(brandMark("nieruchomosci")).toBeNull();
  });

  it("icon.svg jest zgodny z lib/brand-marks.ts (po zmianie marks.json uruchom scripts/render-portal-icons.mjs)", () => {
    for (const slug of Object.keys(PORTALS)) {
      const m = brandMark(slug);
      if (!m) continue;
      expect(readFileSync(path.join(brandDir, slug, "icon.svg"), "utf8"), slug).toBe(iconSvg(m));
      expect(appleIconSvg(m)).toContain(m.icon.bg);
    }
  });

  it("znaki są różne, a w ikonach nie ma długich myślników", () => {
    const svgs = Object.keys(PORTALS).map((s) => brandMark(s)).filter(Boolean).map((m) => iconSvg(m!));
    expect(new Set(svgs).size).toBe(svgs.length);
    for (const svg of svgs) expect(svg).not.toMatch(/[–—]/);
  });
});
