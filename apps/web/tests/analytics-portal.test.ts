import { beforeEach, describe, expect, it } from "vitest";

import { insertPageView, isUndefinedColumn, resetPortalColumnState } from "@/lib/analytics";

const VALUES = Array.from({ length: 15 }, (_, i) => `v${i}`);

function recorder(failWithPortal: unknown = null) {
  const calls: { sql: string; params: unknown[] }[] = [];
  const run = async (sql: string, params: unknown[]) => {
    calls.push({ sql, params });
    if (failWithPortal && /, portal\)/.test(sql)) throw failWithPortal;
  };
  return { calls, run };
}

beforeEach(() => resetPortalColumnState());

describe("insertPageView", () => {
  it("zapisuje slug portalu jako ostatni parametr", async () => {
    const r = recorder();
    await insertPageView(r.run, VALUES, "weterynarze");
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].sql).toContain(", portal)");
    expect(r.calls[0].params).toHaveLength(16);
    expect(r.calls[0].params[15]).toBe("weterynarze");
  });

  it("gdy kolumny portal jeszcze nie ma (42703), zapisuje po staremu i nie ponawia próby z portalem", async () => {
    const r = recorder({ code: "42703", message: "column \"portal\" of relation \"page_views\" does not exist" });
    await insertPageView(r.run, VALUES, "oze", 1_000);
    expect(r.calls).toHaveLength(2);
    expect(r.calls[1].sql).not.toContain("portal");
    expect(r.calls[1].params).toHaveLength(15);
    // kolejne wejście w oknie minuty: od razu stary zapis
    await insertPageView(r.run, VALUES, "oze", 2_000);
    expect(r.calls).toHaveLength(3);
    expect(r.calls[2].sql).not.toContain("portal");
    // po oknie znów próbuje z portalem (migracja mogła już być zastosowana)
    await insertPageView(r.run, VALUES, "oze", 1_000 + 60_000 + 1);
    expect(r.calls[3].sql).toContain(", portal)");
  });

  it("inne błędy nie są połykane", async () => {
    const r = recorder({ code: "23514", message: "check violation" });
    await expect(insertPageView(r.run, VALUES, "oze")).rejects.toMatchObject({ code: "23514" });
    expect(r.calls).toHaveLength(1);
  });
});

describe("isUndefinedColumn", () => {
  it("tylko kod 42703", () => {
    expect(isUndefinedColumn({ code: "42703" })).toBe(true);
    expect(isUndefinedColumn({ code: "42P01" })).toBe(false);
    expect(isUndefinedColumn(undefined)).toBe(false);
  });
});
