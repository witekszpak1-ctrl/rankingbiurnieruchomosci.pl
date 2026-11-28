import { brandAsset } from "@/lib/brand-assets";

// Plik marki bieżącego portalu (brand/<portal>/favicon.ico), powstaje statycznie przy budowaniu.
export const dynamic = "force-static";

export function GET() {
  return brandAsset("favicon.ico", "image/x-icon");
}
