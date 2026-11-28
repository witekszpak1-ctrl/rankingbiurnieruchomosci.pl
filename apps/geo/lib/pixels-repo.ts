import { query } from "./db";
import { EMPTY_PIXELS, type PixelValues } from "./pixels";

/** Piksele per portal (geo.portal_tracking, db/geo/0006_settings_bots.sql). Identyfikatory nie są tajne, ale walidujemy je ściśle. */

type Row = { portal_slug: string; meta_pixel_id: string | null; ga4_id: string | null; google_ads_id: string | null; tiktok_pixel_id: string | null; updated_at: Date };

export type PortalPixels = { slug: string; values: PixelValues; updatedAt: Date | null };

export async function listPortalPixels(): Promise<Map<string, PortalPixels>> {
  const rows = await query<Row>(`select portal_slug, meta_pixel_id, ga4_id, google_ads_id, tiktok_pixel_id, updated_at from geo.portal_tracking`);
  return new Map(
    rows.map((r) => [
      r.portal_slug,
      { slug: r.portal_slug, updatedAt: r.updated_at, values: { metaPixelId: r.meta_pixel_id, ga4Id: r.ga4_id, googleAdsId: r.google_ads_id, tiktokPixelId: r.tiktok_pixel_id } },
    ]),
  );
}

export function pixelsOrEmpty(map: Map<string, PortalPixels>, slug: string): PixelValues {
  return map.get(slug)?.values ?? EMPTY_PIXELS;
}

export async function savePortalPixels(slug: string, v: PixelValues): Promise<boolean> {
  const rows = await query<{ portal_slug: string }>(
    `insert into geo.portal_tracking (portal_slug, meta_pixel_id, ga4_id, google_ads_id, tiktok_pixel_id, updated_at)
     select p.slug, $2, $3, $4, $5, now() from geo.portals p where p.slug = $1
     on conflict (portal_slug) do update set meta_pixel_id = excluded.meta_pixel_id, ga4_id = excluded.ga4_id,
       google_ads_id = excluded.google_ads_id, tiktok_pixel_id = excluded.tiktok_pixel_id, updated_at = now()
     returning portal_slug`,
    [slug, v.metaPixelId, v.ga4Id, v.googleAdsId, v.tiktokPixelId],
  );
  return rows.length > 0;
}
