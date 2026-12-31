import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { budowlane } from "../portals/budowlane";
import { estetyka } from "../portals/estetyka";
import { nieruchomosci } from "../portals/nieruchomosci";
import { oze } from "../portals/oze";
import { przeprowadzki } from "../portals/przeprowadzki";
import { rachunkowe } from "../portals/rachunkowe";
import { remonty } from "../portals/remonty";
import { warsztaty } from "../portals/warsztaty";
import { weterynarze } from "../portals/weterynarze";
import { cardRankingInput, scoreListing, buildParameters } from "@/lib/ranking";

const PORTALS = [budowlane, estetyka, nieruchomosci, oze, przeprowadzki, rachunkowe, remonty, warsztaty, weterynarze];

/** Klucze sekcji "traits:" z pliku branży robota (ostatnia sekcja pliku, klucze z wcięciem dwóch spacji). */
function workerKeys(vertical: string): string[] {
  const yaml = readFileSync(new URL(`../../../packages/verticals/${vertical}/vertical.yaml`, import.meta.url), "utf8");
  const section = yaml.split(/^traits:\n/m)[1] ?? "";
  return [...section.matchAll(/^ {2}([a-z_]+):$/gm)].map((m) => m[1]);
}

describe("informacje dla klienta", () => {
  it("każdy portal ma etykiety dokładnie dla tych cech, których szuka robot", () => {
    for (const portal of PORTALS) {
      expect(portal.traits.map((t) => t.key).sort(), portal.slug).toEqual(workerKeys(portal.verticalSlug).sort());
    }
  });

  it("filtry po informacjach wskazują istniejące cechy", () => {
    for (const portal of PORTALS) {
      const keys = new Set(portal.traits.map((t) => t.key));
      for (const filter of Object.values(portal.catalogView.filters)) {
        if (filter.trait) expect(keys.has(filter.trait), `${portal.slug}: ${filter.trait}`).toBe(true);
      }
    }
  });

  it("każdy portal liczy informacje w wyniku: nieodczytana strona nie obniża wyniku, cztery dają komplet", () => {
    const card = { startDate: null, hasPublicPrices: true, verificationScore: 100, registryConfirmed: true, servicesCount: 6 };
    for (const portal of PORTALS) {
      const params = buildParameters(portal.ranking.weights);
      const score = (traits: string[] | null) => scoreListing(cardRankingInput({ ...card, traits }), new Date(), params);
      expect(score(null).breakdown.map((b) => b.key), portal.slug).not.toContain("informacje");
      expect(score([]).score).toBeLessThan(score(null).score);
      expect(score(["a", "b"]).score).toBeLessThan(score(["a", "b", "c", "d"]).score);
      expect(score(["a", "b", "c", "d"]).breakdown.find((b) => b.key === "informacje")?.value).toBe(1);
    }
  });
});
