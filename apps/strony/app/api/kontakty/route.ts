import { addContact, CONTACT_KINDS, removeContact, type ContactKind } from "@/lib/kontakty";
import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { siteAccess } from "@/lib/panel";
import { field } from "@/lib/text";

/** Dodanie albo usunięcie kontaktu w panelu strony. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const slug = field(form.get("slug"), 64);
  const access = await siteAccess(slug);
  if (!access) return new Response("Nie ma takiej strony", { status: 404 });
  if (!access.manage) return new Response("Brak dostępu", { status: 403 });
  const back = safeBack(form.get("back"), `/s/${slug}/panel/kontakty`);

  const usun = field(form.get("usun"), 64);
  if (usun) {
    await removeContact(slug, usun);
    return seeOther(withQuery(back, { usunieto: "1" }));
  }
  const name = field(form.get("name"), 120);
  const phone = field(form.get("phone"), 40);
  const email = field(form.get("email"), 160);
  if (!name || (!/\d{6,}/.test(phone.replace(/\D/g, "")) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))) return seeOther(withQuery(back, { blad: "dane" }));
  const kindRaw = field(form.get("kind"), 20);
  const kind = (CONTACT_KINDS.some((k) => k.id === kindRaw) ? kindRaw : "inny") as ContactKind;
  await addContact({ slug, name, phone, email, kind, note: field(form.get("note"), 500) });
  return seeOther(withQuery(back, { dodano: "1" }));
}
