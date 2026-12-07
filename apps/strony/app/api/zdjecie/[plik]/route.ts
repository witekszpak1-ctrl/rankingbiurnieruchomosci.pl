import { readPhoto } from "@/lib/oferty";

/** Zdjęcie oferty wgrane w panelu strony (publiczne, jak każde zdjęcie na stronie). */
export async function GET(_req: Request, { params }: { params: Promise<{ plik: string }> }) {
  const { plik } = await params;
  const p = await readPhoto(plik.slice(0, 64));
  if (!p) return new Response("Nie ma takiego zdjęcia", { status: 404 });
  return new Response(new Uint8Array(p.bytes), { headers: { "Content-Type": p.type, "Cache-Control": "public, max-age=31536000, immutable" } });
}
