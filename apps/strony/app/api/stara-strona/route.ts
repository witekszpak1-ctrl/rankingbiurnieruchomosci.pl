import { after } from "next/server";
import { originFrom } from "@/lib/config";
import { demoHash, demoNeedsMeasure, demoSpeed, measureDemo } from "@/lib/demo-szybkosc";
import { demoFor, oldSiteFor } from "@/lib/stara-strona";

/** Publiczne podsumowanie starej strony firmy (liczby z analizy, bez danych osobowych) dla belki i panelu na demach. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const k = { slug: q.get("slug"), id: q.get("analiza") };
  const s = await oldSiteFor(k);
  // Demo tej firmy jeszcze niezmierzone (albo pomiar sprzed tygodnia): mierzymy je w tle, kółka nowej strony pojawią się przy kolejnym otwarciu.
  const dp = k.id ? demoFor(k.id) : null;
  const hash = s && dp ? await demoHash(dp) : null;
  if (dp && hash && demoNeedsMeasure(await demoSpeed(dp), Date.now(), hash)) {
    const origin = originFrom(req);
    after(() => measureDemo(dp, origin, hash).catch(() => {}));
  }
  return Response.json(s, { status: s ? 200 : 404, headers: { "cache-control": "public, max-age=300" } });
}
