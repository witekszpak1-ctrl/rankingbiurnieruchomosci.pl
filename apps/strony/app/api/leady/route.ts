import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { siteAccess } from "@/lib/panel";
import { LEAD_STATUSES, updateLead, type LeadStatus } from "@/lib/store";
import { field } from "@/lib/text";

/** Zmiana etapu i notatki leada w CRM panelu. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });

  const slug = field(form.get("slug"), 64);
  const access = await siteAccess(slug);
  if (!access) return new Response("Nie ma takiej strony", { status: 404 });
  if (!access.manage) return new Response("Brak dostępu", { status: 403 });
  const back = safeBack(form.get("back"), `/s/${slug}/panel/leady`);
  const statusRaw = field(form.get("status"), 20);
  const status = LEAD_STATUSES.some((s) => s.id === statusRaw) ? (statusRaw as LeadStatus) : undefined;
  await updateLead(slug, field(form.get("id"), 64), { status, note: field(form.get("note"), 500) });
  return seeOther(withQuery(back, { zapisano: "1" }));
}
