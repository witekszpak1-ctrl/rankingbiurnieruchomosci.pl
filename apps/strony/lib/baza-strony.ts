import { after } from "next/server";
import { runAnalysis } from "./analiza/run";
import { scoreSite } from "./analiza/oceny";
import { loadBaza, patchProspects, type Prospect } from "./baza";
import { prepareProspect, runGeneration } from "./jobs";
import { createAnalysis, getAnalysis, patchAnalysis } from "./store";
import { loadRatings } from "./wyglad";

export const MAX_SITES = 10;

/** Ocena ogólna 1-5 (wygląd ze zrzutu albo z analizy, szybkość, SEO, wiek strony); null = brak danych. */
export async function overallScores(): Promise<(p: Prospect) => number | null> {
  const ratings = await loadRatings();
  return (p) => {
    const r = p.host ? ratings[p.host.toLowerCase()] : undefined;
    const q = p.quick;
    if (!r && !q) return null;
    return scoreSite({ design: r?.score ?? q?.design ?? undefined, mobile: q?.mobile, desktop: q?.desktop, seo: q?.seo, viewport: q?.viewport, https: q?.https, verdict: q?.verdict }).ogolna ?? null;
  };
}

/** Kandydaci na nową stronę: z mailem i stroną, bez zleconej strony i niepominięci, najgorsi najpierw. */
export async function worstProspects(n: number) {
  const score = await overallScores();
  return (await loadBaza()).items
    .filter((p) => p.email && p.url && p.host && p.status !== "strona" && p.status !== "pominieta")
    .map((p) => ({ p, o: score(p) }))
    .filter((x) => x.o != null)
    .sort((a, b) => a.o! - b.o! || (a.p.quick?.mobile ?? 100) - (b.p.quick?.mobile ?? 100))
    .slice(0, n);
}

/**
 * "Zrób stronę" dla wielu firm z bazy (tylko na polecenie Witka: przycisk w panelu albo jego wyraźna prośba).
 * Brak pełnej analizy = najpierw analiza (z oceną wyglądu), potem strona. Po kolei w tle, z dziennym limitem stron.
 */
export async function makeSitesForProspects(ids: string[], origin: string): Promise<{ started: string[]; refused: string[] }> {
  const all = (await loadBaza()).items.filter((p) => ids.includes(p.brandId)).slice(0, MAX_SITES);
  const todo: { brandId: string; analysisId: string; url: string; host: string; name: string; email: string; analyse: boolean }[] = [];
  const refused: string[] = [];
  for (const p of all) {
    if (!p.email) {
      refused.push(`${p.name}: brak maila`);
      continue;
    }
    const prev = p.analysisId ? await getAnalysis(p.analysisId) : null;
    if ((!prev || prev.status === "blad") && p.url && p.host) {
      const a = await createAnalysis({ url: p.url, domain: p.host, branza: "biura-nieruchomosci" });
      await patchProspects([p.brandId], (x) => {
        x.analysisId = a.id;
        x.status = "strona";
      });
      todo.push({ brandId: p.brandId, analysisId: a.id, url: p.url, host: p.host, name: p.name, email: p.email, analyse: true });
    } else if (prev && prev.status === "gotowa") {
      const why = await prepareProspect(prev.id, p.name, p.email);
      if (why) {
        refused.push(`${p.name}: ${why}`);
        continue;
      }
      await patchProspects([p.brandId], (x) => {
        x.status = "strona";
      });
      todo.push({ brandId: p.brandId, analysisId: prev.id, url: p.url ?? "", host: p.host ?? "", name: p.name, email: p.email, analyse: false });
    } else refused.push(`${p.name}: ${prev ? "analiza jeszcze trwa" : "bez strony"}`);
  }
  if (todo.length)
    after(async () => {
      for (const t of todo) {
        try {
          // Zatrzymane przez Witka (stopSites): firma nie ma już statusu "strona", więc jej nie robimy.
          if ((await loadBaza()).items.find((x) => x.brandId === t.brandId)?.status !== "strona") continue;
          if (t.analyse) {
            await runAnalysis(t.analysisId, t.url, t.host);
            const why = await prepareProspect(t.analysisId, t.name, t.email);
            if (why) {
              console.error(`[baza] strona ${t.host}: ${why}`);
              continue;
            }
            if ((await loadBaza()).items.find((x) => x.brandId === t.brandId)?.status !== "strona") {
              await patchAnalysis(t.analysisId, (x) => {
                x.gen.status = "brak";
              });
              continue;
            }
          }
          await runGeneration(t.analysisId, origin);
        } catch (e) {
          console.error(`[baza] strona ${t.host}: ${(e as Error).message}`);
        }
      }
    });
  return { started: todo.map((t) => t.name), refused };
}

/** Zatrzymanie zleconych stron (Witek 9.12: "zatrzymaj to tworzenie"): firmy wracają do "po analizie", niezaczęte strony nie ruszą. */
export async function stopSites(ids: string[]): Promise<number> {
  const items = (await loadBaza()).items.filter((p) => ids.includes(p.brandId) && p.status === "strona");
  for (const p of items) {
    const a = p.analysisId ? await getAnalysis(p.analysisId) : null;
    if (a && a.gen.status !== "gotowa")
      await patchAnalysis(a.id, (x) => {
        if (x.status === "czeka" || x.status === "trwa") {
          x.status = "blad";
          x.error = "Zatrzymane przez operatora.";
        }
        if (x.gen.status === "czeka" || x.gen.status === "trwa") {
          x.gen.status = "blad";
          x.gen.error = "Zatrzymane przez operatora.";
        }
      });
  }
  await patchProspects(
    items.map((p) => p.brandId),
    (x) => {
      x.status = "analiza";
    },
  );
  return items.length;
}
