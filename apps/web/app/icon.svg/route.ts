import { brandAsset } from "@/lib/brand-assets";

// Plik marki bieżącego portalu (brand/<portal>/icon.svg), powstaje statycznie przy budowaniu.
export const dynamic = "force-static";

export function GET() {
  return brandAsset("icon.svg", "image/svg+xml");
}
