/**
 * Piksele ustawione per portal w apps/geo (/admin/ustawienia), tabela geo.portal_tracking (db/geo/0006_settings_bots.sql).
 * Portal czyta wyłącznie kolumny z identyfikatorami (grant na kolumnach dla roli katalog_app). Jedno zapytanie na instancję,
 * odświeżane co 5 minut. Brak tabeli, brak uprawnień albo błąd bazy = brak pikseli z tego źródła: strona nigdy się przez to nie psuje.
 * Same identyfikatory trafiają do przeglądarki dopiero przez /api/sledzenie i są ładowane po zgodzie (components/CookieConsent.tsx).
 */
import { query } from "./db";
import { memoize } from "./memo";
import { currentPortal } from "./portal";
import { TOOLS, type ToolKey } from "./tracking-tools";

export type PortalPixelIds = Partial<Record<ToolKey, string>>;

export const PORTAL_PIXELS_TTL_MS = 300_000;

type Row = { meta_pixel_id: string | null; ga4_id: string | null; google_ads_id: string | null; tiktok_pixel_id: string | null };

/** Wiersz tabeli na identyfikatory narzędzi. Każdy musi przejść wzorzec narzędzia, inaczej jest pomijany (żadnych skryptów z niezweryfikowanego tekstu). */
export function idsFromRow(row: Partial<Row> | null | undefined): PortalPixelIds {
  if (!row) return {};
  const raw: Partial<Record<ToolKey, string | null | undefined>> = {
    metaPixel: row.meta_pixel_id,
    ga4: row.ga4_id,
    googleAds: row.google_ads_id,
    tiktok: row.tiktok_pixel_id,
  };
  const out: PortalPixelIds = {};
  for (const tool of TOOLS) {
    const v = raw[tool.key];
    if (typeof v === "string" && tool.pattern.test(v)) out[tool.key] = v;
  }
  return out;
}

/** Identyfikatory portalu mają pierwszeństwo przed ogólnym ustawieniem, ale tylko dla pól, które faktycznie wpisano. */
export function mergeIds(base: PortalPixelIds, portal: PortalPixelIds): PortalPixelIds {
  return { ...base, ...portal };
}

async function load(): Promise<PortalPixelIds> {
  try {
    const rows = await query<Row>(
      `select meta_pixel_id, ga4_id, google_ads_id, tiktok_pixel_id from geo.portal_tracking where portal_slug = $1`,
      [currentPortal().slug],
    );
    return idsFromRow(rows[0]);
  } catch {
    return {};
  }
}

const cached = memoize(load, PORTAL_PIXELS_TTL_MS);

export function getPortalPixelIds(): Promise<PortalPixelIds> {
  return cached();
}
