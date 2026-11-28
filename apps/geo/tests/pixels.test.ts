import { describe, expect, it } from "vitest";

import { groupBotPages, aiBotsPages } from "@/lib/master";
import { EMPTY_PIXELS, parsePixelForm, pixelCount } from "@/lib/pixels";

describe("parsePixelForm", () => {
  it("puste pola = brak pikseli", () => {
    expect(parsePixelForm({})).toEqual({ ok: true, values: EMPTY_PIXELS });
  });
  it("przyjmuje poprawne identyfikatory, normalizuje wielkość liter i spacje", () => {
    const r = parsePixelForm({ metaPixelId: " 123456789012345 ", ga4Id: "g-abcdef1234", googleAdsId: "aw-123456789", tiktokPixelId: "cabcdefghijklmnopqrs" });
    expect(r).toEqual({ ok: true, values: { metaPixelId: "123456789012345", ga4Id: "G-ABCDEF1234", googleAdsId: "AW-123456789", tiktokPixelId: "CABCDEFGHIJKLMNOPQRS" } });
    if (r.ok) expect(pixelCount(r.values)).toBe(4);
  });
  it("Meta: dokładnie 15-16 cyfr", () => {
    expect(parsePixelForm({ metaPixelId: "12345678901234" }).ok).toBe(false);
    expect(parsePixelForm({ metaPixelId: "12345678901234567" }).ok).toBe(false);
    expect(parsePixelForm({ metaPixelId: "1234567890123456" }).ok).toBe(true);
    expect(parsePixelForm({ metaPixelId: "12345678901234a" }).ok).toBe(false);
  });
  it("GA4, Google Ads i TikTok: zły format odrzucony", () => {
    expect(parsePixelForm({ ga4Id: "UA-12345-1" }).ok).toBe(false);
    expect(parsePixelForm({ googleAdsId: "123456789" }).ok).toBe(false);
    expect(parsePixelForm({ googleAdsId: "AW-12" }).ok).toBe(false);
    expect(parsePixelForm({ tiktokPixelId: "krotki" }).ok).toBe(false);
  });
  it("odrzuca próby wstrzyknięcia skryptu", () => {
    for (const bad of ["1');alert(1);//", "<script>x</script>", "G-ABC\"onload=1", "AW-1\n2"]) {
      expect(parsePixelForm({ metaPixelId: bad }).ok).toBe(false);
      expect(parsePixelForm({ ga4Id: bad }).ok).toBe(false);
      expect(parsePixelForm({ googleAdsId: bad }).ok).toBe(false);
      expect(parsePixelForm({ tiktokPixelId: bad }).ok).toBe(false);
    }
  });
});

describe("strony botów", () => {
  const rows = [
    { bot: "OAI-SearchBot", path: "/", views7: 3, views30: 10 },
    { bot: "OAI-SearchBot", path: "/ranking/krakow", views7: 5, views30: 12 },
    { bot: "ClaudeBot", path: "/", views7: 1, views30: 4 },
    { bot: "Googlebot", path: "/", views7: 40, views30: 200 },
  ];
  it("grupuje wg bota, od najczęstszego, z najpopularniejszymi stronami", () => {
    const g = groupBotPages(rows, 1);
    expect(g.map((x) => x.bot)).toEqual(["Googlebot", "OAI-SearchBot", "ClaudeBot"]);
    expect(g[1]).toMatchObject({ views30: 22, views7: 8, ai: "OpenAI" });
    expect(g[1].pages).toEqual([{ path: "/ranking/krakow", views7: 5, views30: 12 }]);
    expect(g[0].ai).toBeNull();
  });
  it("strony wszystkich botów AI razem, bez wyszukiwarek", () => {
    expect(aiBotsPages(rows)).toEqual([
      { path: "/ranking/krakow", views7: 5, views30: 12 },
      { path: "/", views7: 4, views30: 14 },
    ].sort((a, b) => b.views30 - a.views30));
  });
});
