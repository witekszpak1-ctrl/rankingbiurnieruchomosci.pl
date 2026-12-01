import { describe, expect, it } from "vitest";

import { allowedTools, isTrackingExcludedPath } from "@/lib/portal-tracking-gate";
import { idsFromRow, mergeIds } from "@/lib/portal-tracking";

const ALL = { metaPixel: "123456789012345", ga4: "G-ABCDEF1234", googleAds: "AW-123456789", tiktok: "CABCDEFGHIJKLMNOPQRS" };

describe("idsFromRow", () => {
  it("brak wiersza lub puste pola = brak pikseli", () => {
    expect(idsFromRow(null)).toEqual({});
    expect(idsFromRow({ meta_pixel_id: null, ga4_id: null, google_ads_id: null, tiktok_pixel_id: null })).toEqual({});
  });
  it("mapuje kolumny na narzędzia", () => {
    expect(idsFromRow({ meta_pixel_id: ALL.metaPixel, ga4_id: ALL.ga4, google_ads_id: ALL.googleAds, tiktok_pixel_id: ALL.tiktok })).toEqual(ALL);
  });
  it("odrzuca wartości niezgodne ze wzorcem (brak wstrzyknięcia skryptu)", () => {
    const out = idsFromRow({ meta_pixel_id: "1');alert(1);//", ga4_id: "G-AB'];x", google_ads_id: "AW-1<script>", tiktok_pixel_id: "abc def" });
    expect(out).toEqual({});
  });
});

describe("mergeIds", () => {
  it("identyfikatory portalu nadpisują ogólne tylko dla wpisanych pól", () => {
    expect(mergeIds({ ga4: "G-OLD12345", metaPixel: "111111111111111" }, { metaPixel: "222222222222222" })).toEqual({ ga4: "G-OLD12345", metaPixel: "222222222222222" });
    expect(mergeIds({ ga4: "G-OLD12345" }, {})).toEqual({ ga4: "G-OLD12345" });
  });
});

describe("allowedTools (bramka zgody)", () => {
  it("bez zgody nie ładuje niczego", () => {
    expect(allowedTools(ALL, { statistics: false, marketing: false }).size).toBe(0);
  });
  it("zgoda na statystyki: tylko GA4", () => {
    expect([...allowedTools(ALL, { statistics: true, marketing: false })]).toEqual(["ga4"]);
  });
  it("zgoda na marketing: Meta, Google Ads i TikTok, bez GA4", () => {
    expect([...allowedTools(ALL, { statistics: false, marketing: true })].sort()).toEqual(["googleAds", "metaPixel", "tiktok"]);
  });
  it("pełna zgoda: wszystkie wpisane narzędzia, nic ponad to", () => {
    expect(allowedTools(ALL, { statistics: true, marketing: true }).size).toBe(4);
    expect(allowedTools({}, { statistics: true, marketing: true }).size).toBe(0);
  });
  it("GTM wymaga zgody na którąkolwiek kategorię", () => {
    expect(allowedTools({ gtm: "GTM-ABCD123" }, { statistics: false, marketing: false }).size).toBe(0);
    expect(allowedTools({ gtm: "GTM-ABCD123" }, { statistics: false, marketing: true }).has("gtm")).toBe(true);
  });
});

describe("isTrackingExcludedPath (panel administratora bez narzędzi)", () => {
  it("panel i logowanie do panelu są wyłączone", () => {
    expect(isTrackingExcludedPath("/admin")).toBe(true);
    expect(isTrackingExcludedPath("/admin/login")).toBe(true);
    expect(isTrackingExcludedPath("/admin/analityka")).toBe(true);
  });

  it("strony publiczne działają normalnie", () => {
    expect(isTrackingExcludedPath("/")).toBe(false);
    expect(isTrackingExcludedPath("/administracja-nieruchomosci")).toBe(false);
    expect(isTrackingExcludedPath("/biuro/admin")).toBe(false);
    expect(isTrackingExcludedPath(null)).toBe(false);
  });
});
