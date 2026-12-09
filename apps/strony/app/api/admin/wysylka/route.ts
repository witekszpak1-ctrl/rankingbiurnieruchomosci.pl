import { isOperator, sessionEmail } from "@/lib/auth";
import { originFrom } from "@/lib/config";
import { sameOrigin, seeOther, withQuery } from "@/lib/http";
import { field } from "@/lib/text";
import { sendSiteToFirm, setAuto } from "@/lib/wysylka";

/**
 * Mail do firm z linkiem do ich nowej strony (/admin/produkcja): przycisk "Akceptuję, wyślij" przy stronie
 * i przełącznik automatu (wysyłka zaraz po zrobieniu strony).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const email = await sessionEmail();
  if (!email || !isOperator(email)) return new Response("Brak dostępu", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const back = "/admin/produkcja";
  const [action, id] = field(form.get("action"), 100).split(":");

  if (action === "auto") {
    await setAuto(id === "on", email);
    return seeOther(withQuery(back, { info: id === "on" ? "auto-wl" : "auto-wyl" }));
  }
  if (action === "wyslij" && id) {
    const r = await sendSiteToFirm(id, originFrom(req), "operator", email);
    return seeOther(withQuery(back, r.ok ? { info: "wyslano" } : { info: "nie", powod: r.why.slice(0, 200) }));
  }
  return seeOther(back);
}
