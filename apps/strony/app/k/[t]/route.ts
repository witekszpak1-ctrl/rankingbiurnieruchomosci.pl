import { originFrom, siteUrl } from "@/lib/config";
import { readToken, recordClick, type Cel } from "@/lib/klik";
import { demoFor } from "@/lib/stara-strona";

export const dynamic = "force-dynamic";

const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

/** Link z maila do firmy: zapisuje kliknięcie (albo otwarcie, ?c=o) i przekierowuje na stronę lub panel (lib/klik.ts). */
export async function GET(req: Request, ctx: { params: Promise<{ t: string }> }) {
  const { t } = await ctx.params;
  const q = new URL(req.url).searchParams.get("c");
  const c: Cel = q === "panel" ? "panel" : q === "o" ? "o" : "strona";
  const id = await readToken(decodeURIComponent(t));
  const slug = id ? await recordClick(id, c).catch(() => null) : null;
  if (c === "o") return new Response(GIF, { headers: { "content-type": "image/gif", "cache-control": "no-store, max-age=0" } });
  const origin = originFrom(req);
  const demo = id && c === "strona" ? demoFor(id) : null;
  const to = demo ? origin + demo : slug ? siteUrl(origin, slug) + (c === "panel" ? "/panel" : "") : origin;
  return Response.redirect(to, 302);
}
