import { after } from "next/server";
import { runAnalysis } from "@/lib/analiza/run";
import { isOperator, sessionEmail } from "@/lib/auth";
import { loadBaza, mergeRanking, patchProspects } from "@/lib/baza";
import { originFrom } from "@/lib/config";
import { safeBack, sameOrigin, seeOther } from "@/lib/http";
import { generateForProspect, prepareProspect, runGeneration, startAnalysesInRow } from "@/lib/jobs";
import { startBulk, stopBulk } from "@/lib/baza-analiza";
import { fetchRankingFirms, katalogReady } from "@/lib/katalog";
import { createAnalysis, getAnalysis } from "@/lib/store";
import { field } from "@/lib/text";

const MAX_BATCH = 25;
const MAX_SITES = 10;

/**
 * Baza firm z rankingu: import z katalogu, analiza zaznaczonych stron, nowa strona dla firmy, pominięcie.
 * Nic tutaj nie wysyła maili do firm.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  if (!isOperator(await sessionEmail())) return new Response("Brak dostępu", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  // Powrót z zachowanymi filtrami, sortowaniem i stroną listy (np. ?sort=najgorsze&s=3), bez starego komunikatu.
  const back = backWithFilters(form.get("back"));
  // Przyciski w wierszach tabeli wysyłają formularz w tle (BazaWTle) i chcą odpowiedzi bez przekierowania, żeby nie gubić filtrów.
  const quiet = req.headers.get("x-w-tle") === "1";
  const go = (q: Record<string, string>) => (quiet ? Response.json(q) : seeOther(withFilters(back, q)));
  // Przycisk w wierszu tabeli niesie akcję i firmę naraz ("strona:<id>"), reszta przycisków działa na zaznaczonych.
  const [action, one] = field(form.get("action"), 100).split(":");
  const ids = one ? [one] : form
    .getAll("id")
    .map((v) => field(v, 64))
    .filter(Boolean)
    .slice(0, 500);

  if (action === "import") {
    if (!katalogReady()) return go({ info: "brak-bazy" });
    try {
      const r = await mergeRanking(await fetchRankingFirms(field(form.get("branza"), 40) || "nieruchomosci"));
      return go({ info: "import", nowe: String(r.added), razem: String(r.total) });
    } catch (err) {
      console.error(`[baza] import: ${(err as Error).message}`);
      return go({ info: "blad-importu" });
    }
  }

  if (action === "wszystkie") {
    await startBulk();
    return go({ info: "wszystkie" });
  }
  if (action === "zatrzymaj") {
    await stopBulk();
    return go({ info: "zatrzymano" });
  }

  if (!ids.length) return go({ info: "nic" });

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
    return go({ info: "analizy", ile: String(jobs.length) });
  }

  if (action === "strona") {
    const p = (await loadBaza()).items.find((x) => x.brandId === ids[0]);
    if (!p) return go({ info: "nic" });
    if (!p.email) return go({ info: "bez-maila" });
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
          const why = await prepareProspect(a.id, name, email);
          if (why) console.error(`[baza] strona ${host}: ${why}`);
          else await runGeneration(a.id, origin);
        } catch (e) {
          console.error(`[baza] analiza i strona ${host}: ${(e as Error).message}`);
        }
      });
      return go({ info: "analiza-strona" });
    }
    if (!p.analysisId) return go({ info: "bez-analizy" });
    const why = await generateForProspect(p.analysisId, p.name, p.email, originFrom(req));
    if (why) return go({ info: "odmowa", powod: why });
    await patchProspects([p.brandId], (x) => {
      x.status = "strona";
    });
    return go({ info: "strona" });
  }

  // Zbiorczo "Zrób stronę" dla zaznaczonych (tylko po kliknięciu Witka). Brak pełnej analizy = najpierw analiza, potem strona.
  // Wszystko po kolei w tle, z dziennym limitem stron (prepareProspect).
  if (action === "strony") {
    const all = (await loadBaza()).items.filter((p) => ids.includes(p.brandId)).slice(0, MAX_SITES);
    const todo: { analysisId: string; url: string; host: string; name: string; email: string; analyse: boolean }[] = [];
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
        todo.push({ analysisId: a.id, url: p.url, host: p.host, name: p.name, email: p.email, analyse: true });
      } else if (prev && prev.status === "gotowa") {
        const why = await prepareProspect(prev.id, p.name, p.email);
        if (why) {
          refused.push(`${p.name}: ${why}`);
          continue;
        }
        await patchProspects([p.brandId], (x) => {
          x.status = "strona";
        });
        todo.push({ analysisId: prev.id, url: p.url ?? "", host: p.host ?? "", name: p.name, email: p.email, analyse: false });
      } else refused.push(`${p.name}: ${prev ? "analiza jeszcze trwa" : "bez strony"}`);
    }
    if (todo.length) {
      const origin = originFrom(req);
      after(async () => {
        for (const t of todo) {
          try {
            if (t.analyse) {
              await runAnalysis(t.analysisId, t.url, t.host);
              const why = await prepareProspect(t.analysisId, t.name, t.email);
              if (why) {
                console.error(`[baza] strona ${t.host}: ${why}`);
                continue;
              }
            }
            await runGeneration(t.analysisId, origin);
          } catch (e) {
            console.error(`[baza] strona ${t.host}: ${(e as Error).message}`);
          }
        }
      });
    }
    return go({ info: "strony", ile: String(todo.length), ...(refused.length ? { powod: refused.slice(0, 5).join("; ") } : {}) });
  }

  if (action === "pomin" || action === "przywroc") {
    await patchProspects(ids, (p) => {
      p.status = action === "pomin" ? "pominieta" : p.analysisId ? "analiza" : "nowa";
    });
    return go({ info: "zapisano" });
  }

  return seeOther(back);
}

const INFO_KEYS = ["info", "nowe", "razem", "ile", "powod"];

function backWithFilters(v: FormDataEntryValue | null): string {
  const path = safeBack(v, "/admin/baza");
  if (typeof v !== "string" || path !== "/admin/baza") return path;
  const q = new URLSearchParams(v.split("#")[0].split("?")[1] ?? "");
  for (const k of INFO_KEYS) q.delete(k);
  const s = q.toString();
  return s.length <= 500 ? `${path}${s ? `?${s}` : ""}` : path;
}

function withFilters(back: string, extra: Record<string, string>): string {
  const [path, query] = back.split("?");
  const q = new URLSearchParams(query ?? "");
  for (const [k, v] of Object.entries(extra)) q.set(k, v);
  const s = q.toString();
  return `${path}${s ? `?${s}` : ""}`;
}
