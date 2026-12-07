import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { clientIp, hit } from "@/lib/ratelimit";
import { originFrom, siteUrl } from "@/lib/config";
import { mails, sendMail } from "@/lib/mail";
import { getSiteEntry } from "@/lib/sites";
import { addLead } from "@/lib/store";
import { field } from "@/lib/text";

/** Formularz kontaktowy ze strony klienta: zapis leada i powrót na tę samą podstronę z komunikatem. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });

  const slug = field(form.get("slug"), 64);
  const entry = await getSiteEntry(slug);
  if (!entry) return new Response("Nie ma takiej strony", { status: 404 });
  const back = safeBack(form.get("back"), `/s/${slug}`);
  const source = field(form.get("source"), 20).replace(/[^a-z]/g, "") || "kontakt";
  const anchor = `f-${source}`;

  if (field(form.get("website"), 200)) return seeOther(withQuery(back, { ok: source }, anchor)); // pułapka na boty
  if (!hit(`lead:${clientIp(req)}`, 8, 10 * 60_000)) return seeOther(withQuery(back, { blad: "limit", f: source }, anchor));

  const name = field(form.get("name"), 120);
  const phone = field(form.get("phone"), 40);
  const email = field(form.get("email"), 160);
  // Dodatkowe pola z formularzy przeniesionych ze starej strony klienta (name="pole:<etykieta>"), dopisane do wiadomości.
  const extras: string[] = [];
  for (const [k, v] of form.entries()) {
    if (!k.startsWith("pole:") || typeof v !== "string" || extras.length >= 15) continue;
    const val = field(v, 500);
    if (val) extras.push(`${field(k.slice(5), 60)}: ${val}`);
  }
  const message = [field(form.get("message"), 2000), extras.join("\n")].filter(Boolean).join("\n\n").slice(0, 4000);
  const phoneOk = phone.replace(/\D/g, "").length >= 7;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  if (!phoneOk && !emailOk) return seeOther(withQuery(back, { blad: "kontakt", f: source }, anchor));

  await addLead({ slug, name, phone: phoneOk ? phone : "", email: emailOk ? email : "", message, source });
  // Strona klienta: powiadomienie właściciela (bez danych kontaktowych w treści maila, są w panelu).
  if (entry.stored) {
    const who = name || (phoneOk ? "osoba z telefonem" : "osoba z e-mailem");
    const panel = `${siteUrl(originFrom(req), slug)}/panel`;
    await sendMail(mails.newLead(entry.stored.ownerEmail, entry.site.company.name, who, panel)).catch(() => {});
  }
  return seeOther(withQuery(back, { ok: source }, anchor));
}
