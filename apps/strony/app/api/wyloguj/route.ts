import { clearCookie, PENDING_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { safeBack, sameOrigin, seeOther } from "@/lib/http";

/** Wylogowanie: kasuje sesję i wraca na podaną stronę. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  const back = safeBack(form?.get("back") ?? null, "/logowanie");
  return seeOther(back, [clearCookie(req, SESSION_COOKIE), clearCookie(req, PENDING_COOKIE)]);
}
