import { oldSiteShot } from "@/lib/stara-strona";

/** Zrzut starej strony firmy do panelu "Zamów tę stronę". */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const k = { slug: q.get("slug"), id: q.get("analiza") };
  const shot = await oldSiteShot(k, q.get("nowa") === "1");
  if (!shot) return new Response("Brak zrzutu", { status: 404 });
  return new Response(Buffer.from(shot.bytes), { headers: { "content-type": shot.type, "cache-control": "public, max-age=3600" } });
}
