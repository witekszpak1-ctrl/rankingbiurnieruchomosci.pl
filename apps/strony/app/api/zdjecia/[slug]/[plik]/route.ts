import { readPhoto, readPhotoResized } from "@/lib/zdjecia";

/** ?w=480|720|840|960|1080|1280 daje pomniejszone webp (srcset w demach). Zdjęcia ofert i galerii skopiowane ze starej strony klienta (lib/zdjecia.ts). Nazwa pliku to skrót, więc treść się nie zmienia. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; plik: string }> }) {
  const { slug, plik } = await params;
  const w = Number(new URL(req.url).searchParams.get("w") || 0);
  const p = w ? await readPhotoResized(slug, plik, w) : await readPhoto(slug, plik);
  if (!p) return new Response("Nie znaleziono", { status: 404 });
  return new Response(new Uint8Array(p.data), {
    headers: { "Content-Type": p.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
