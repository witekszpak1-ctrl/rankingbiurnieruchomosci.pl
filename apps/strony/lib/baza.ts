import { db } from "./db";
import type { RankingFirm } from "./katalog";

/**
 * Baza firm z rankingu (zakładka /admin/baza): firmy (ze stroną albo bez) i ich maile, które analizujemy i dla których robimy nowe strony.
 * Cała lista w jednym rekordzie "prospect/ranking", bo import nadpisuje tysiące wierszy naraz (plik JSON zapisuje się wtedy raz).
 */

export type ProspectStatus = "nowa" | "analiza" | "strona" | "pominieta";

export type Prospect = RankingFirm & {
  status: ProspectStatus;
  analysisId: string | null;
  note: string;
  importedAt: number;
  updatedAt: number;
};

type Store = { importedAt: number; items: Prospect[] };
const ID = "ranking";

export async function loadBaza(): Promise<Store> {
  const s = (await db.get<Store>("prospect", ID))?.data ?? { importedAt: 0, items: [] };
  // Starsze importy brały tylko firmy z potwierdzoną stroną i nie miały pola "site".
  for (const p of s.items) p.site ??= p.host ? "potwierdzona" : "brak";
  return s;
}

async function saveBaza(s: Store): Promise<void> {
  await db.put<Store>("prospect", ID, null, s);
}

/** Import: nowe firmy dochodzą ze statusem "nowa", istniejące dostają świeży adres i e-mail, a ich status zostaje. */
export async function mergeRanking(firms: RankingFirm[]): Promise<{ added: number; updated: number; total: number }> {
  const now = Date.now();
  const s = await loadBaza();
  const byId = new Map(s.items.map((p) => [p.brandId, p]));
  let added = 0;
  let updated = 0;
  for (const f of firms) {
    const prev = byId.get(f.brandId);
    if (prev) {
      Object.assign(prev, f, { updatedAt: now });
      updated++;
    } else {
      byId.set(f.brandId, { ...f, status: "nowa", analysisId: null, note: "", importedAt: now, updatedAt: now });
      added++;
    }
  }
  const items = [...byId.values()];
  await saveBaza({ importedAt: now, items });
  return { added, updated, total: items.length };
}

export async function patchProspects(ids: string[], fn: (p: Prospect) => void): Promise<Prospect[]> {
  const set = new Set(ids);
  const s = await loadBaza();
  const hit: Prospect[] = [];
  for (const p of s.items) {
    if (set.has(p.brandId)) {
      fn(p);
      p.updatedAt = Date.now();
      hit.push(p);
    }
  }
  if (hit.length) await saveBaza(s);
  return hit;
}
