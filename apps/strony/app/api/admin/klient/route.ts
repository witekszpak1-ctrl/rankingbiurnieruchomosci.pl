import { isOperator, sessionEmail } from "@/lib/auth";
import { isStage } from "@/lib/crm";
import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { patchAnalysis } from "@/lib/store";
import { field } from "@/lib/text";

/**
 * CRM operatora: etap klienta (ręczny albo powrót do liczonego z danych) i notatka.
 * Formularz z karty klienta albo listy (przekierowanie) albo JSON z tablicy Kanban (przeciągnięcie karty).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  if (!isOperator(await sessionEmail())) return new Response("Brak dostępu", { status: 403 });

  if ((req.headers.get("content-type") ?? "").includes("application/json")) {
    const body = (await req.json().catch(() => null)) as { id?: unknown; etap?: unknown } | null;
    const id = typeof body?.id === "string" ? body.id.slice(0, 40) : "";
    const raw = typeof body?.etap === "string" ? body.etap : "";
    if (!id || !isStage(raw)) return Response.json({ ok: false }, { status: 400 });
    const ok = await patchAnalysis(id, (a) => {
      a.crm = { stage: raw, note: a.crm?.note ?? "", updatedAt: Date.now() };
    });
    return Response.json({ ok: Boolean(ok) }, { status: ok ? 200 : 404 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const id = field(form.get("id"), 40);
  const back = safeBack(form.get("back"), "/admin/klienci");
  const stageRaw = field(form.get("etap"), 20);
  const stage = isStage(stageRaw) ? stageRaw : null;
  const note = field(form.get("note"), 2000);
  const ok = await patchAnalysis(id, (a) => {
    a.crm = { stage, note, updatedAt: Date.now() };
  });
  if (!ok) return new Response("Nie ma takiego klienta", { status: 404 });
  if (back.startsWith("/admin/klienci/")) return seeOther(withQuery(back, { zapisano: "1" }));
  // Lista: wracamy na ten sam widok i do tego samego wiersza.
  const widok = field(form.get("widok"), 10).replace(/[^a-z]/g, "");
  return seeOther(withQuery(back, { ...(widok ? { widok } : {}), zapisano: "1" }, `k-${id}`));
}
