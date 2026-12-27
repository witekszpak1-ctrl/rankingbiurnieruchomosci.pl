import { AWARD_MAIL_PORTAL } from "@/lib/award-mail";
import { loadAwardMailData } from "@/lib/award-mail-repo";
import { currentPortal } from "@/lib/portal";

export const dynamic = "force-dynamic";

/**
 * Firmy z 1. miejsca, do których wolno napisać o odznace (czyta to wysyłka we flyilo, lib/laureaci.ts). Same identyfikatory
 * firm: bez adresów i bez powodu, dla którego kogoś tu nie ma (prośba o usunięcie, wypisanie, brak maila). Błąd bazy = 503,
 * wtedy flyilo nie wysyła nic.
 */
export async function GET(): Promise<Response> {
  if (currentPortal().slug !== AWARD_MAIL_PORTAL) return new Response(null, { status: 404 });
  try {
    const { queue } = await loadAwardMailData();
    return Response.json({ firmy: queue.filter((r) => r.place === 1).map((r) => r.brandId) }, { headers: { "Cache-Control": "public, max-age=60", "X-Robots-Tag": "noindex" } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
