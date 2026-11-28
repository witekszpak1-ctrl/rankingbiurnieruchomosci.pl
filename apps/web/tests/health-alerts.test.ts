import { describe, expect, it } from "vitest";

import { buildAlerts } from "../lib/health-alerts";

const now = Date.parse("2026-11-28T16:00:00Z");
const ago = (h: number) => new Date(now - h * 3_600_000).toISOString();

describe("buildAlerts", () => {
  it("nic, gdy wszystko działa", () => {
    expect(buildAlerts({ pending: "10", last_described: ago(3), last_session: ago(3), last_run: ago(1), failed: null }, now)).toEqual([]);
  });
  it("opisy i sesja stoją, automat nie działa, błędy kroków", () => {
    const a = buildAlerts(
      { pending: "252", last_described: ago(50), last_session: ago(20), last_run: ago(8), failed: [{ stage: "search", n: 3 }] },
      now,
    );
    expect(a.map((x) => x.level)).toEqual(["bad", "bad", "bad", "warn"]);
    expect(a[0].text).toContain("2 dni");
    expect(a[0].text).toContain("252");
    expect(a[3].text).toContain("search (3)");
  });
  it("bez paczek brak alertu o opisach", () => {
    const a = buildAlerts({ pending: "0", last_described: ago(50), last_session: ago(3), last_run: ago(1), failed: [] }, now);
    expect(a).toEqual([]);
  });
});
