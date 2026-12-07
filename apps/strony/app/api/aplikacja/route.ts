import { originFrom } from "@/lib/config";
import { sameOrigin, seeOther, withQuery } from "@/lib/http";
import { notifyOperators } from "@/lib/mail";
import { clientIp, hit } from "@/lib/ratelimit";
import { addInquiry } from "@/lib/store";
import { field } from "@/lib/text";

const BACK = "/aplikacje";
const ANCHOR = "zapytaj";

/**
 * Formularz "Powiedz nam, czego potrzebujesz" ze strony /aplikacje. Zapisujemy zapytanie i powiadamiamy operatorów.
 * Pole "website" to pułapka na boty (ukryte przed ludźmi): gdy jest wypełnione, udajemy sukces i nic nie zapisujemy.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  if (field(form.get("website"), 200)) return seeOther(withQuery(BACK, { zapytanie: "ok" }, ANCHOR));
  if (!hit(`aplikacja:${clientIp(req)}`, 5, 15 * 60_000)) return seeOther(withQuery(BACK, { zapytanie: "limit" }, ANCHOR));

  const message = field(form.get("message"), 4000);
  const name = field(form.get("name"), 120);
  const company = field(form.get("company"), 160);
  const email = field(form.get("email"), 160);
  const phone = field(form.get("phone"), 40);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  if (message.length < 10 || !name || !emailOk) return seeOther(withQuery(BACK, { zapytanie: "blad" }, ANCHOR));

  await addInquiry({ name, company, email, phone, message });
  await notifyOperators(
    `Zapytanie o aplikację: ${company || name}`,
    `Nowe zapytanie ze strony z aplikacjami na zamówienie.\n\nOd: ${name}${company ? `, ${company}` : ""} <${email}>\nTelefon: ${phone || "-"}\n\n${message}\n\nWszystkie zapytania: ${originFrom(req)}/admin/zapytania`,
  ).catch(() => {});
  return seeOther(withQuery(BACK, { zapytanie: "ok" }, ANCHOR));
}
