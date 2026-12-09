import { getSite } from "@/lib/sites";
import { readLogo } from "@/lib/zdjecia";

/** Logo firmy podane z naszego serwera (kopia z ich strony, lib/zdjecia.ts readLogo). */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await getSite(slug).catch(() => null);
  const url = site?.company.logoUrl;
  if (!url || !/^https?:\/\//.test(url)) return new Response("Brak logo", { status: 404 });
  const p = await readLogo(slug, url);
  if (!p) return new Response("Brak logo", { status: 404 });
  return new Response(new Uint8Array(p.data), {
    headers: {
      "Content-Type": p.type,
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
    },
  });
}
