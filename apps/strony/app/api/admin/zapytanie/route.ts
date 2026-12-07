import { isOperator, sessionEmail } from "@/lib/auth";
import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { ORDER_STATUSES, updateInquiry, type OrderStatus } from "@/lib/store";
import { field } from "@/lib/text";

const isStatus = (v: unknown): v is OrderStatus => typeof v === "string" && ORDER_STATUSES.some((s) => s.id === v);

/** Zapytania o aplikacje: etap obsługi (formularz albo JSON z tablicy Kanban) i notatka operatora. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  if (!isOperator(await sessionEmail())) return new Response("Brak dostępu", { status: 403 });

  if ((req.headers.get("content-type") ?? "").includes("application/json")) {
    const body = (await req.json().catch(() => null)) as { id?: unknown; status?: unknown } | null;
    const id = typeof body?.id === "string" ? body.id.slice(0, 64) : "";
    if (!id || !isStatus(body?.status)) return Response.json({ ok: false }, { status: 400 });
    const ok = await updateInquiry(id, { status: body.status });
    return Response.json({ ok }, { status: ok ? 200 : 404 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const id = field(form.get("id"), 64);
  const back = safeBack(form.get("back"), "/admin/zapytania");
  const raw = field(form.get("status"), 20);
  const ok = await updateInquiry(id, { status: isStatus(raw) ? raw : undefined, note: field(form.get("note"), 1000) });
  if (!ok) return new Response("Nie ma takiego zapytania", { status: 404 });
  return seeOther(withQuery(back, { zapisano: "1" }));
}
