import { describe, expect, it } from "vitest";

import { bareDomain, crmStatsConfig, crmTrafficUrl, fetchCrmTraffic, parseCrmTraffic } from "@/lib/crm-traffic";

describe("crm-traffic", () => {
  it("bez tokenu zostaje tabela odwiedzin", () => {
    expect(crmStatsConfig({})).toBeNull();
    expect(crmStatsConfig({ CRM_STATS_TOKEN: "t" })).toEqual({ base: "https://witekcrm.com", token: "t" });
    expect(crmStatsConfig({ CRM_STATS_TOKEN: "t", CRM_STATS_URL: "http://crm:3000/" })?.base).toBe("http://crm:3000");
  });

  it("domena z rejestru portali", () => {
    expect(bareDomain("https://www.RankingRachunkowych.pl/")).toBe("rankingrachunkowych.pl");
    expect(bareDomain(null)).toBeNull();
    expect(bareDomain("brak")).toBeNull();
  });

  it("adres zapytania", () => {
    expect(crmTrafficUrl("https://witekcrm.com", ["a.pl", "b.pl"], 30)).toBe("https://witekcrm.com/api/webhooks/aistats/ruch?domain=a.pl&domain=b.pl&days=30");
  });

  it("odpowiedź CRM sprowadzona do typów AI Stats", () => {
    const d = parseCrmTraffic({
      traffic: [{ day: "2026-12-18", isBot: false, views: "5", visitors: 3 }, { day: "2026-12-18", isBot: true, bot: "GPTBot", views: 2 }, { day: "zly" }],
      referrers: [{ host: "google.com", views: 4, visitors: 2 }],
      botPages: [{ bot: "GPTBot", path: "/", views7: 1, views30: 2 }],
      humanPages: [{ path: "/x", views7: 1, views30: 1 }],
      byDomain: [{ domain: "a.pl", humanViews: 5, botViews: 2 }],
    });
    expect(d.traffic).toEqual([
      { day: "2026-12-18", isBot: false, bot: null, views: 5, visitors: 3 },
      { day: "2026-12-18", isBot: true, bot: "GPTBot", views: 2, visitors: 0 },
    ]);
    expect(d.byDomain[0]).toEqual({ domain: "a.pl", humanViews: 5, botViews: 2 });
    expect(parseCrmTraffic(null).traffic).toEqual([]);
  });

  it("wysyła token i rzuca przy błędzie CRM", async () => {
    let auth = "";
    const ok = (async (_u: string, init: RequestInit) => {
      auth = (init.headers as Record<string, string>).authorization;
      return new Response(JSON.stringify({ traffic: [] }), { status: 200 });
    }) as unknown as typeof fetch;
    await fetchCrmTraffic({ base: "https://x", token: "tok" }, ["q.pl"], 30, ok, 1);
    expect(auth).toBe("Bearer tok");
    const bad = (async () => new Response("", { status: 401 })) as unknown as typeof fetch;
    await expect(fetchCrmTraffic({ base: "https://x", token: "tok" }, ["z.pl"], 30, bad, 1)).rejects.toThrow("CRM 401");
  });
});
