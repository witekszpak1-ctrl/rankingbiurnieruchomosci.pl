import { brandAsset } from "@/lib/brand-assets";

// Plik marki bieżącego portalu (brand/<portal>/apple-icon.png), powstaje statycznie przy budowaniu.
export const dynamic = "force-static";

export function GET() {
  return brandAsset("apple-icon.png", "image/png");
}
