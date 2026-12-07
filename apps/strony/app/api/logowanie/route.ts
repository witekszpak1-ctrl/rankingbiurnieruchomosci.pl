import {
  clearCookie,
  isOperator,
  issueCode,
  loginAvailable,
  normEmail,
  PENDING_COOKIE,
  pendingCookie,
  pendingEmail,
  sessionCookie,
  verifyCode,
} from "@/lib/auth";
import { originFrom } from "@/lib/config";
import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { confirmAndGenerate } from "@/lib/jobs";
import { mails, sendMail } from "@/lib/mail";
import { clientIp, hit } from "@/lib/ratelimit";
import { sitesOwnedBy } from "@/lib/store";
import { field } from "@/lib/text";

const WINDOW = 15 * 60_000;

/**
 * Logowanie kodem z maila. action=wyslij: kod na podany adres (tylko operatorom i właścicielom stron, ale odpowiedź
 * jest zawsze ta sama, żeby nie zdradzać, kto ma u nas konto). action=kod: sprawdzenie kodu i sesja na 30 dni.
 * action=ponow: nowy kod na ten sam adres. Kod z formularza analizy potwierdza e-mail i uruchamia robienie strony.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });

  const action = field(form.get("action"), 10);
  const dalej = safeBack(form.get("dalej"), "/logowanie");
  const analysisId = field(form.get("analiza"), 40).replace(/[^0-9a-f-]/g, "");
  const ip = clientIp(req);
  // Błędy przy kodzie z analizy wracają na stronę analizy, pozostałe na stronę logowania.
  const codePage = (q: Record<string, string>) =>
    analysisId ? withQuery(`/analiza/${analysisId}`, q, "kod") : withQuery("/logowanie", { krok: "kod", dalej, ...q });

  if (!(await loginAvailable())) return seeOther(withQuery("/logowanie", { blad: "wylaczone", dalej }));

  if (action === "wyslij") {
    if (!hit(`kod-ip:${ip}`, 10, WINDOW)) return seeOther(withQuery("/logowanie", { blad: "limit", dalej }));
    const email = normEmail(field(form.get("email"), 254));
    if (!email) return seeOther(withQuery("/logowanie", { blad: "email", dalej }));
    if (isOperator(email) || (await sitesOwnedBy(email)).length > 0) {
      const code = await issueCode(email, {});
      if (!code) return seeOther(withQuery("/logowanie", { blad: "limit", dalej }));
      await sendMail(mails.code(email, code, false));
    }
    const pending = await pendingCookie(req, email);
    return seeOther(withQuery("/logowanie", { krok: "kod", dalej }), pending ? [pending] : []);
  }

  if (action === "ponow") {
    const email = await pendingEmail();
    if (!email) return seeOther(withQuery("/logowanie", { blad: "sesja", dalej }));
    if (!hit(`kod-ip:${ip}`, 10, WINDOW)) return seeOther(codePage({ blad: "limit" }));
    if (analysisId || isOperator(email) || (await sitesOwnedBy(email)).length > 0) {
      const code = await issueCode(email, analysisId ? { analysisId } : {});
      if (!code) return seeOther(codePage({ blad: "limit" }));
      await sendMail(mails.code(email, code, Boolean(analysisId)));
    }
    return seeOther(codePage({ info: "wyslano" }));
  }

  if (action === "kod") {
    const email = await pendingEmail();
    if (!email) return seeOther(analysisId ? withQuery(`/analiza/${analysisId}`, { blad: "sesja" }, "kontakt") : withQuery("/logowanie", { blad: "sesja", dalej }));
    if (!hit(`kod-sprawdz:${ip}`, 20, WINDOW)) return seeOther(codePage({ blad: "limit" }));
    const r = await verifyCode(email, field(form.get("kod"), 12));
    if (!r.ok) return seeOther(codePage({ blad: r.reason }));

    const session = await sessionCookie(req, email);
    const cookies = [clearCookie(req, PENDING_COOKIE), ...(session ? [session] : [])];
    if (r.purpose.analysisId) {
      await confirmAndGenerate(r.purpose.analysisId, email, originFrom(req), ip);
      return seeOther(`/analiza/${r.purpose.analysisId}`, cookies);
    }
    return seeOther(dalej, cookies);
  }

  return seeOther(withQuery("/logowanie", { dalej }));
}
