/**
 * Pliki marki portalu (ikona, ikona iOS, favicon, ikony manifestu): leżą w brand/<slug>/, a trasy w app/ wybierają
 * katalog według currentPortal() (zmienna PORTAL jest stała w czasie budowania, więc odpowiedzi powstają statycznie).
 * Portal nieruchomości ma tu własne, niezmienione pliki. Opis: docs/geo/silnik-branz.md.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { currentPortal } from "@/lib/portal";

export function brandAsset(file: string, contentType: string): Response {
  const buf = readFileSync(path.join(process.cwd(), "brand", currentPortal().slug, file));
  return new Response(new Uint8Array(buf), {
    headers: { "content-type": contentType, "cache-control": "public, max-age=86400, stale-while-revalidate=604800" },
  });
}
