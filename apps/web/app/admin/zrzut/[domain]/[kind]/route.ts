import { requireAdmin } from "@/lib/admin-auth";
import { getSiteShot } from "@/lib/site-review";

// Screen strony firmy z przeglądu stron (tabela site_review_shots): /admin/zrzut/<domena>/desktop albo /mobile.
// Tylko dla zalogowanego administratora (middleware chroni /admin, a tu sprawdzamy jeszcze raz) i tylko dla firm
// z branży bieżącego portalu.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KINDS = new Set(["desktop", "mobile"]);

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ domain: string; kind: string }> }) {
  await requireAdmin();
  const { domain, kind } = await params;
  if (!UUID_RE.test(domain) || !KINDS.has(kind)) return new Response("Nie znaleziono", { status: 404 });
  const image = await getSiteShot(domain, kind);
  if (!image) return new Response("Nie znaleziono", { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "private, max-age=3600",
      "x-robots-tag": "noindex",
    },
  });
}
