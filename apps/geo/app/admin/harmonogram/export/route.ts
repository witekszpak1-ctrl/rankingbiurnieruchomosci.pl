import { parseActivityFilters, skipCategory } from "@/lib/activity";
import { loadActivity, loadSkipped } from "@/lib/activity-repo";
import { toCsv } from "@/lib/admin-stats";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

/** Historia z podziałem na portale do CSV. Tylko administrator; bez sesji i dla zwykłego konta 404. */
export async function GET(request: Request): Promise<Response> {
  const user = await currentUser();
  if (!user?.isAdmin) return new Response("Nie znaleziono.", { status: 404, headers: HEADERS });
  const params = new URL(request.url).searchParams;
  const f = parseActivityFilters(Object.fromEntries(params));
  const day = new Date().toISOString().slice(0, 10);
  const download = (csv: string, name: string) =>
    new Response(csv, { headers: { ...HEADERS, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}-${day}.csv"` } });
  if (params.get("dane") === "pominiete") {
    const skipped = await loadSkipped(f.portal || null);
    return download(
      toCsv(["kiedy", "portal", "firma", "domena", "rodzaj", "powod"], skipped.map((s) => [s.at, s.slug, s.firm, s.host, skipCategory(s.code, s.reason), s.reason])),
      "pominiete",
    );
  }
  const rows = await loadActivity(f.unit, f.portal || null, true);
  const csv = toCsv(
    ["okres_czas_tajski", "portal", "tury_claude", "napisane_przez_claude", "opisy_zapisane", "opublikowane", "nowe_strony", "zapytania_litescrape", "przebiegi_robota", "bledy"],
    rows.map((r) => [r.bucket, r.portal, r.turns, r.written, r.descriptions, r.published, r.newDomains, r.calls, r.runs, r.failed]),
  );
  return download(csv, `historia-${f.unit === "day" ? "dni" : "godziny"}`);
}
