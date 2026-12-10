import { isOperator, sessionEmail } from "@/lib/auth";
import { sameOrigin, seeOther, withQuery } from "@/lib/http";
import { fetchInbox, markInMail } from "@/lib/poczta-odbior";
import { loadSettings } from "@/lib/settings";
import { field } from "@/lib/text";

/** Poczta przychodząca w /admin/poczta: "Pobierz pocztę" i oznaczanie maila jako przeczytany / nieprzeczytany. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const email = await sessionEmail();
  if (!email || !isOperator(email)) return new Response("Brak dostępu", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const action = field(form.get("action"), 100);
  const id = field(form.get("id"), 100);

  if (action === "odbierz") {
    await loadSettings();
    const s = await fetchInbox();
    return seeOther(withQuery("/admin/poczta", s.error ? { info: "blad" } : { info: "pobrano", n: String(s.fetched) }));
  }
  if ((action === "przeczytane" || action === "nieprzeczytane") && id) {
    await markInMail(id, action === "przeczytane");
    return seeOther(action === "nieprzeczytane" ? "/admin/poczta" : withQuery("/admin/poczta", { id }));
  }
  return seeOther("/admin/poczta");
}
