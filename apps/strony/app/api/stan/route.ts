import { originFrom, siteUrl } from "@/lib/config";
import { redoGeneration, resumeStuckProspects } from "@/lib/jobs";
import { fromOurWorkflow } from "@/lib/github-oidc";
import { listListings } from "@/lib/oferty";
import { productionList } from "@/lib/produkcja";
import { listStoredSites } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Stan serwisu dla automatu z repozytorium (akcja flyilo-stan): strony w produkcji i zrobione strony.
 * Bez adresów e-mail i danych klientów, tylko to, co potrzebne do sprawdzenia stron. Dostęp: token OIDC z GitHuba.
 */
export async function GET(req: Request) {
  if (!(await fromOurWorkflow(req))) return new Response("Brak dostępu", { status: 403 });
  const slug = new URL(req.url).searchParams.get("strona");
  if (slug && /^[\w-]{1,80}$/.test(slug)) {
    // Cała strona (bloki, kolory, wygląd) i próbka ofert - do sprawdzenia i odtworzenia lokalnie.
    const s = (await listStoredSites(300)).find((x) => x.site.slug === slug);
    const offers = await listListings(slug);
    return Response.json({ strona: s?.site ?? null, oferty: offers.slice(0, 5).map((l) => ({ tytul: l.title, zdjecia: l.photos, zrodlo: l.sourceUrl })) });
  }
  const days = Math.min(60, Math.max(1, Number(new URL(req.url).searchParams.get("dni")) || 7));
  const since = Date.now() - days * 24 * 3600_000;
  const sites = (await listStoredSites(300)).filter((s) => s.createdAt >= since);
  return Response.json({
    teraz: Date.now(),
    produkcja: await productionList(days),
    strony: await Promise.all(
      sites.map(async (s) => ({
        slug: s.site.slug,
        url: siteUrl("https://flyilo.com", s.site.slug),
        firma: s.site.company.name,
        miasto: s.site.company.city,
        zrodlo: s.source,
        utworzona: s.createdAt,
        wyglad: s.site.theme.design ?? s.site.theme.look,
        kolory: [s.site.theme.primary, s.site.theme.accent],
        bloki: s.site.blocks.map((b) => b.type),
        oferty: (await listListings(s.site.slug)).length,
        kompletnosc: s.completeness ?? null,
        uwagi: s.notes,
      })),
    ),
  });
}

/** Dopchnięcie stron z bazy, które utknęły po analizie (strona nie ruszyła). Ten sam dostęp co GET. */
export async function POST(req: Request) {
  if (!(await fromOurWorkflow(req))) return new Response("Brak dostępu", { status: 403 });
  const ponow = (new URL(req.url).searchParams.get("ponow") ?? "").split(",").filter((x) => /^[\w-]{6,64}$/.test(x));
  if (ponow.length) return Response.json({ ponowione: (await redoGeneration(ponow, originFrom(req))).length });
  const r = await resumeStuckProspects(originFrom(req));
  return Response.json({ ruszyly: r.started.length, odmowy: r.refused.length, powody: r.refused.map((x) => x.replace(/^.*?: /, "")) });
}
