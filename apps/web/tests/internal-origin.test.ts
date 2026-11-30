import { describe, expect, it } from "vitest";

import { internalOrigin } from "@/lib/internal-origin";

describe("internalOrigin", () => {
  it("na własnym serwerze za proxy woła siebie po http, bo po https nic nie słucha", () => {
    expect(internalOrigin("https://localhost:3000", {})).toBe("http://127.0.0.1:3000");
    expect(internalOrigin("https://rankingbiurnieruchomosci.pl", { PORT: "3005" })).toBe("http://127.0.0.1:3005");
  });

  it("lokalnie po http i na Vercelu adres żądania zostaje bez zmian", () => {
    expect(internalOrigin("http://localhost:3100", {})).toBe("http://localhost:3100");
    expect(internalOrigin("https://rankingbiurnieruchomosci.pl", { VERCEL: "1" })).toBe("https://rankingbiurnieruchomosci.pl");
  });
});
