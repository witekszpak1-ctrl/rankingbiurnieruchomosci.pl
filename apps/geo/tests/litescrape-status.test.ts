import { describe, expect, it } from "vitest";

import { liteScrapeStatus } from "@/lib/litescrape-status";

const NOW = new Date("2026-11-29T16:00:00Z");
const at = (h: number) => new Date(NOW.getTime() - h * 3_600_000);
const s = (remaining: number, h: number, status = "active") => ({ remaining, status, checkedAt: at(h) });

describe("saldo LiteScrape", () => {
  it("bez próbek: nieznane", () => {
    expect(liteScrapeStatus([], 0, NOW).level).toBe("unknown");
  });
  it("tempo z różnicy próbek i liczba dni", () => {
    const r = liteScrapeStatus([s(100_000, 0), s(110_000, 12)], 0, NOW);
    expect(Math.round(r.perDay)).toBe(20_000);
    expect(r.daysLeft).toBeCloseTo(5);
    expect(r.level).toBe("ok");
  });
  it("ostrzega przy małym saldzie albo krótkim zapasie dni", () => {
    expect(liteScrapeStatus([s(10_000, 0)], 7_000, NOW).level).toBe("warn");
    expect(liteScrapeStatus([s(50_000, 0), s(80_000, 24)], 0, NOW).level).toBe("warn");
  });
  it("brak salda to błąd, stare dane to nieznane", () => {
    expect(liteScrapeStatus([s(0, 0)], 0, NOW).level).toBe("bad");
    expect(liteScrapeStatus([s(90_000, 8)], 0, NOW).level).toBe("unknown");
  });
  it("po doładowaniu liczy tempo z przebiegów", () => {
    expect(liteScrapeStatus([s(200_000, 0), s(10_000, 12)], 14_000, NOW).perDay).toBe(2_000);
  });
});
