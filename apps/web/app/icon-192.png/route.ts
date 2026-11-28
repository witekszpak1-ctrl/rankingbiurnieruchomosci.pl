import { brandAsset } from "@/lib/brand-assets";

// Plik marki bieżącego portalu (brand/<portal>/icon-192.png), powstaje statycznie przy budowaniu.
export const dynamic = "force-static";

export function GET() {
  return brandAsset("icon-192.png", "image/png");
}
