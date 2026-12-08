import { after } from "next/server";
import { runAnalysis } from "@/lib/analiza/run";
import { isOperator, sessionEmail } from "@/lib/auth";
import { loadBaza, mergeRanking, patchProspects } from "@/lib/baza";
import { originFrom } from "@/lib/config";
import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { generateForProspect, startAnalysesInRow } from "@/lib/jobs";
import { startBulk, stopBulk } from "@/lib/baza-analiza";
import { fetchRankingFirms, katalogReady } from "@/lib/katalog";
import { createAnalysis, getAnalysis } from "@/lib/store";
import { field } from "@/lib/text";

const MAX_BATCH = 25;

/**
 * Baza firm z rankingu: import z katalogu, analiza zaznaczonych stron, nowa strona dla firmy, pominięcie.
 * Nic tutaj nie wysyła maili do firm.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  if (!isOperator(await sessionEmail())) return new Response("Brak dostępu", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const back = safeBack(form.get("back"), "/admin/baza");
  // Przycisk w wierszu tabeli niesie akcję i firmę naraz ("strona:<id>"), reszta przycisków działa na zaznaczonych.
  const [action, one] = field(form.get("action"), 100).split(":");
  const ids = one ? [one] : form
    .getAll("id")
    .map((v) => field(v, 64))
    .filter(Boolean)
    .slice(0, 500);

  if (action === "import") {
    if (!katalogReady()) return seeOther(withQuery(back, { info: "brak-bazy" }));
    try {
      const r = await mergeRanking(await fetchRankingFirms(field(form.get("branza"), 40) || "nieruchomosci"));
      return seeOther(withQuery(back, { info: "import", nowe: String(r.added), razem: String(r.total) }));
    } catch (err) {
      console.error(`[baza] import: ${(err as Error).message}`);
      return seeOther(withQuery(back, { info: "blad-importu" }));
    }
  }

  if (action === "wszystkie") {
    await startBulk();
    return seeOther(withQuery(back, { info: "wszystkie" }));
  }
  if (action === "zatrzymaj") {
    await stopBulk();
    return seeOther(withQuery(back, { info: "zatrzymano" }));
  }

  if (!ids.length) return seeOther(withQuery(back, { info: "nic" }));

  if (action === "analizuj") {
    const all = (await loadBaza()).items;
    // Ponowna analiza, gdy poprzedniej nie ma w bazie albo się nie udała (wcześniej przycisk nic wtedy nie robił).
    const pick: typeof all = [];
    for (const p of all) {
      if (pick.length >= MAX_BATCH || !ids.includes(p.brandId) || !p.url || !p.host) continue;
      const prev = p.analysisId ? await getAnalysis(p.analysisId) : null;
      if (!prev || prev.status === "blad") pick.push(p);
    }
    const jobs: { id: string; url: string; domain: string; brandId: string }[] = [];
    for (const p of pick) {
      if (!p.url || !p.host) continue;
      const a = await createAnalysis({ url: p.url, domain: p.host, branza: "biura-nieruchomosci" });
      jobs.push({ id: a.id, url: p.url, domain: p.host, brandId: p.brandId });
    }
    const map = new Map(jobs.map((j) => [j.brandId, j.id]));
    await patchProspects([...map.keys()], (p) => {
      p.analysisId = map.get(p.brandId) ?? p.analysisId;
      p.status = "analiza";
    });
    startAnalysesInRow(jobs);
    return seeOther(withQuery(back, { info: "analizy", ile: String(jobs.length) }));
  }

  if (action === "strona") {
    const p = (await loadBaza()).items.find((x) => x.brandId === ids[0]);
    if (!p) return seeOther(withQuery(back, { info: "nic" }));
    if (!p.email) return seeOther(withQuery(back, { info: "bez-maila" }));
    // Bez pełnej analizy (np. tylko szybka ocena): robimy analizę i zaraz po niej stronę, jednym kliknięciem.
    const prev = p.analysisId ? await getAnalysis(p.analysisId) : null;
    if ((!prev || prev.status === "blad") && p.url && p.host) {
      const a = await createAnalysis({ url: p.url, domain: p.host, branza: "biura-nieruchomosci" });
      await patchProspects([p.brandId], (x) => {
        x.analysisId = a.id;
        x.status = "strona";
      });
      const origin = originFrom(req);
      const { url, host, name, email } = p;
      after(async () => {
        try {
          await runAnalysis(a.id, url, host);
          const why = await generateForProspect(a.id, name, email, origin);
          if (why) console.error(`[baza] strona ${host}: ${why}`);
        } catch (e) {
          console.error(`[baza] analiza i strona ${host}: ${(e as Error).message}`);
        }
      });
      return seeOther(withQuery(back, { info: "analiza-strona" }));
    }
    if (!p.analysisId) return seeOther(withQuery(back, { info: "bez-analizy" }));
    const why = await generateForProspect(p.analysisId, p.name, p.email, originFrom(req));
    if (why) return seeOther(withQuery(back, { info: "odmowa", powod: why }));
    await patchProspects([p.brandId], (x) => {
      x.status = "strona";
    });
    return seeOther(withQuery(back, { info: "strona" }));
  }

  if (action === "pomin" || action === "przywroc") {
    await patchProspects(ids, (p) => {
      p.status = action === "pomin" ? "pominieta" : p.analysisId ? "analiza" : "nowa";
    });
    return seeOther(withQuery(back, { info: "zapisano" }));
  }

  return seeOther(back);
}
