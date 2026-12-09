import { loadBaza } from "./baza";
import { listListings } from "./oferty";
import { getAnalysis, getStoredSite, listAnalyses, type Analysis } from "./store";

/**
 * Strony w produkcji i świeżo zrobione: jedna lista dla zakładki /admin/produkcja i dla podglądu stanu (/api/stan).
 * Etap liczymy z analizy i robienia strony, żeby operator widział, co się dzieje, bez zgadywania.
 */
export type ProdStage = "analiza" | "strona" | "gotowa" | "blad";
export type ProdRow = {
  analysisId: string;
  name: string;
  city: string;
  domain: string;
  stage: ProdStage;
  step: string;
  error: string | null;
  slug: string | null;
  fromBase: boolean; // zlecona z bazy firm (firma nie wie o stronie)
  startedAt: number;
  finishedAt: number | null;
  offers: number | null; // ile ofert ze starej strony ma już podstrony
  design: string | null;
  /** Mail do firmy z linkiem (tylko strony z bazy): wysłany, czeka na akceptację, nie poszedł (z powodem), brak maila. */
  mail: { state: "wyslany" | "czeka" | "blad" | "brak"; at: number | null; by: "auto" | "operator" | null; note: string | null; clicks?: import("./klik").Clicks | null } | null;
};

const STALE_MS = 45 * 60_000;

function stageOf(a: Analysis): { stage: ProdStage; step: string; error: string | null } {
  if (a.status === "blad") return { stage: "blad", step: "Analiza się nie udała", error: a.error };
  if (a.status !== "gotowa") return { stage: "analiza", step: a.step || "Analiza strony", error: null };
  if (a.gen.status === "gotowa") return { stage: "gotowa", step: "Gotowe", error: null };
  if (a.gen.status === "blad") return { stage: "blad", step: "Robienie strony się nie udało", error: a.gen.error };
  if (a.gen.status === "brak") return { stage: "strona", step: "Analiza gotowa, czekamy na start strony", error: null };
  return { stage: "strona", step: a.gen.step || "Robimy stronę", error: null };
}

export async function productionList(days = 7): Promise<ProdRow[]> {
  const since = Date.now() - days * 24 * 3600_000;
  const baza = await loadBaza();
  const byAnalysis = new Map(baza.items.filter((p) => p.analysisId).map((p) => [p.analysisId as string, p]));
  const ids = new Set<string>();
  for (const p of baza.items) if (p.status === "strona" && p.analysisId) ids.add(p.analysisId);
  for (const a of await listAnalyses(300)) if (a.gen.status !== "brak" && (a.gen.startedAt ?? 0) >= since) ids.add(a.id);
  const rows: ProdRow[] = [];
  for (const id of ids) {
    const a = await getAnalysis(id);
    if (!a) continue;
    const p = byAnalysis.get(id);
    const s = stageOf(a);
    const started = a.gen.startedAt ?? a.createdAt;
    if (s.stage === "gotowa" && started < since) continue;
    // Robota, która stoi dłużej niż 45 minut, to w praktyce błąd (np. restart serwera w trakcie).
    if ((s.stage === "analiza" || s.stage === "strona") && Date.now() - a.updatedAt > STALE_MS) {
      s.stage = "blad";
      s.error = `Nic się nie dzieje od ${Math.round((Date.now() - a.updatedAt) / 60_000)} min (${s.step}).`;
    }
    const slug = a.gen.slug;
    const stored = slug ? await getStoredSite(slug) : null;
    const d = stored?.site.theme.design;
    rows.push({
      analysisId: a.id,
      name: stored?.site.company.name || p?.name || a.contact?.name || a.domain,
      city: stored?.site.company.city || p?.city || "",
      domain: a.domain,
      ...s,
      slug,
      fromBase: a.contact?.source === "ranking" || Boolean(p),
      startedAt: started,
      finishedAt: a.gen.finishedAt,
      offers: slug ? (await listListings(slug)).filter((l) => l.source === "skan").length : null,
      design: d ? `${d.fonts}, ${d.hero}, ${d.surface}, ${d.shape}` : null,
      mail: a.contact?.source !== "ranking" ? null
        : a.outreach?.sentAt ? { state: "wyslany", at: a.outreach.sentAt, by: a.outreach.by, note: null, clicks: a.outreach.clicks ?? null }
        : !a.contact.email ? { state: "brak", at: null, by: null, note: "Firma nie ma maila." }
        : a.outreach?.error ? { state: "blad", at: null, by: a.outreach.by, note: a.outreach.error }
        : { state: "czeka", at: null, by: null, note: null },
    });
  }
  const order: Record<ProdStage, number> = { strona: 0, analiza: 1, blad: 2, gotowa: 3 };
  return rows.sort((x, y) => order[x.stage] - order[y.stage] || y.startedAt - x.startedAt);
}

export async function runningCount(): Promise<number> {
  return (await productionList(2)).filter((r) => r.stage === "analiza" || r.stage === "strona").length;
}
