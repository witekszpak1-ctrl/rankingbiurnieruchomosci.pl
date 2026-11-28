import { brandAsset } from "@/lib/brand-assets";

// Pliki marki bieżącego portalu (brand/<portal>/<plik>), powstają statycznie przy budowaniu. Adresy /favicon.ico,
// /icon.svg, /apple-icon.png, /icon-192.png i /icon-512.png prowadzą tu przez przepisanie w next.config.mjs.
// Trasy nie leżą w app/favicon.ico itd., bo Next traktuje takie nazwy jak pliki metadanych i build na Vercelu
// (z pamięcią podręczną) szukał ich jako plików.
const TYPES: Record<string, string> = {
  "favicon.ico": "image/x-icon",
  "icon.svg": "image/svg+xml",
  "apple-icon.png": "image/png",
  "icon-192.png": "image/png",
  "icon-512.png": "image/png",
};

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(TYPES).map((file) => ({ file }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const type = TYPES[file];
  if (!type) return new Response("Nie znaleziono", { status: 404 });
  return brandAsset(file, type);
}
