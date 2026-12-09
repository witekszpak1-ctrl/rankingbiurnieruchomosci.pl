import { oldSiteFor } from "@/lib/stara-strona";

/** Publiczne podsumowanie starej strony firmy (liczby z analizy, bez danych osobowych) dla belki i panelu na demach. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const k = { slug: q.get("slug"), id: q.get("analiza") };
  const s = await oldSiteFor(k);
  return Response.json(s, { status: s ? 200 : 404, headers: { "cache-control": "public, max-age=600" } });
}
