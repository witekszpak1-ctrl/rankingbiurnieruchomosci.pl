import { ADMIN_PREFIX, adminLogin, MIN_PASSWORD, normLogin, setAdminPassword, setupTokenOk } from "@/lib/admin-haslo";
import { isOperator, sessionCookie, sessionEmail } from "@/lib/auth";
import { sameOrigin, seeOther, withQuery } from "@/lib/http";
import { clientIp, hit } from "@/lib/ratelimit";
import { field } from "@/lib/text";

/**
 * Ustawienie albo zmiana loginu i hasła administratora. Pierwszy raz: tylko z jednorazowym tokenem z serwera
 * (STRONY_SETUP_TOKEN) i tylko, gdy hasła jeszcze nie ma. Później: tylko zalogowany operator.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  if (!hit(`ustaw-haslo:${clientIp(req)}`, 10, 15 * 60_000)) return new Response("Za dużo prób", { status: 429 });

  const token = field(form.get("t"), 200);
  const back = (blad: string) => seeOther(withQuery("/ustaw-haslo", token ? { t: token, blad } : { blad }));
  const existing = await adminLogin();
  const operator = isOperator(await sessionEmail());
  if (!(operator || (!existing && setupTokenOk(token)))) return back("dostep");

  const login = normLogin(field(form.get("login"), 64));
  const password = field(form.get("haslo"), 200);
  const repeat = field(form.get("haslo2"), 200);
  if (!login) return back("login");
  if (password.length < MIN_PASSWORD) return back("krotkie");
  if (password !== repeat) return back("rozne");

  await setAdminPassword(login, password);
  const session = await sessionCookie(req, `${ADMIN_PREFIX}${login}`);
  return seeOther("/admin", session ? [session] : []);
}
