/**
 * Piksele śledzące per portal: ścisła walidacja identyfikatorów (żaden znak spoza wzorca nie trafi do bazy ani do skryptu).
 * Te same wzorce ma ograniczenie check w db/geo/0006_settings_bots.sql. Piksele ładują się na portalu dopiero po zgodzie
 * odwiedzającego (apps/web: components/CookieConsent.tsx): GA4 to statystyki, Meta, TikTok i Google Ads to marketing.
 */

export type PixelKey = "metaPixelId" | "ga4Id" | "googleAdsId" | "tiktokPixelId";

export type PixelDef = { key: PixelKey; column: string; label: string; placeholder: string; pattern: RegExp; help: string; category: "statistics" | "marketing" };

export const PIXELS: PixelDef[] = [
  { key: "metaPixelId", column: "meta_pixel_id", label: "Piksel Meta (Facebook, Instagram)", placeholder: "123456789012345", pattern: /^[0-9]{15,16}$/, help: "15-16 cyfr (Menedżer zdarzeń Meta).", category: "marketing" },
  { key: "ga4Id", column: "ga4_id", label: "Google Analytics 4", placeholder: "G-XXXXXXXXXX", pattern: /^G-[A-Z0-9]{6,12}$/, help: "Identyfikator pomiaru G- i znaki (Analytics > Strumienie danych).", category: "statistics" },
  { key: "googleAdsId", column: "google_ads_id", label: "Google Ads (konwersje)", placeholder: "AW-123456789", pattern: /^AW-[0-9]{6,15}$/, help: "AW- i cyfry (Tag Google w Google Ads).", category: "marketing" },
  { key: "tiktokPixelId", column: "tiktok_pixel_id", label: "Piksel TikTok", placeholder: "CXXXXXXXXXXXXXXXXXXX", pattern: /^[A-Z0-9]{15,25}$/, help: "Wielkie litery i cyfry, około 20 znaków (TikTok Ads Manager).", category: "marketing" },
];

export type PixelValues = Record<PixelKey, string | null>;

export const EMPTY_PIXELS: PixelValues = { metaPixelId: null, ga4Id: null, googleAdsId: null, tiktokPixelId: null };

/** Pole formularza do wartości do zapisu. Puste = brak piksela. Zły format = komunikat, nic nie jest zapisywane. */
export function parsePixelForm(raw: Partial<Record<PixelKey, string>>): { ok: true; values: PixelValues } | { ok: false; error: string } {
  const values: PixelValues = { ...EMPTY_PIXELS };
  for (const def of PIXELS) {
    let v = (raw[def.key] ?? "").replace(/[\s​-‍﻿]/g, "");
    if (!v) continue;
    if (def.key === "ga4Id" || def.key === "googleAdsId" || def.key === "tiktokPixelId") v = v.toUpperCase();
    if (!def.pattern.test(v)) return { ok: false, error: `${def.label}: nieprawidłowy format (np. ${def.placeholder}). ${def.help}` };
    values[def.key] = v;
  }
  return { ok: true, values };
}

export function pixelCount(v: PixelValues): number {
  return PIXELS.filter((d) => v[d.key]).length;
}
