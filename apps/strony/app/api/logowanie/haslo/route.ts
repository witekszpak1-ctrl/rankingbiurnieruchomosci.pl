import { ADMIN_PREFIX, checkAdminPassword, normLogin } from "@/lib/admin-haslo";
import { loginAvailable, sessionCookie } from "@/lib/auth";
import { sameOrigin, seeOther, withQuery } from "@/lib/http";
import { clientIp, hit } from "@/lib/ratelimit";
import { field } from "@/lib/text";

const WINDOW = 15 * 60_000;

/** Logowanie administratora loginem i hasłem. Po sukcesie sesja na 30 dni i panel operatora. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  if (!(await loginAvailable())) return seeOther(withQuery("/logowanie", { blad: "wylaczone", tryb: "haslo" }));

  const ip = clientIp(req);
  if (!hit(`haslo-ip:${ip}`, 8, WINDOW) || !hit("haslo-wszyscy", 40, WINDOW)) {
    return seeOther(withQuery("/logowanie", { blad: "limit", tryb: "haslo" }));
  }
  const login = normLogin(field(form.get("login"), 64));
  const password = field(form.get("haslo"), 200);
  if (!login || !password || !(await checkAdminPassword(login, password))) {
    return seeOther(withQuery("/logowanie", { blad: "haslo", tryb: "haslo" }));
  }
  const session = await sessionCookie(req, `${ADMIN_PREFIX}${login}`);
  return seeOther("/admin", session ? [session] : []);
}
