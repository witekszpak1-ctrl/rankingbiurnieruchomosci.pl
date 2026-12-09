import { seeOther } from "@/lib/http";
import { decodeEmail, suppress, verifyUnsubscribe } from "@/lib/wysylka";

/**
 * Wypisanie z maili do firm. Formularz ze strony /wypisz (przycisk, nie samo wejście w link: skanery poczty
 * otwierają linki same) i jedno kliknięcie z programu pocztowego (List-Unsubscribe-Post).
 */
export async function POST(req: Request) {
  const u = new URL(req.url);
  const form = await req.formData().catch(() => null);
  const e = String(form?.get("e") ?? u.searchParams.get("e") ?? "");
  const t = String(form?.get("t") ?? u.searchParams.get("t") ?? "");
  const email = decodeEmail(e);
  if (!email || !(await verifyUnsubscribe(email, t))) return seeOther("/wypisz?blad=link");
  await suppress(email, "wypisanie");
  return seeOther("/wypisz?gotowe=1");
}
