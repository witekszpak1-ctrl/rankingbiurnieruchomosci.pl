import { sameOrigin, seeOther, withQuery } from "@/lib/http";
import { clientIp, hit } from "@/lib/ratelimit";
import { notifyOperators } from "@/lib/mail";
import { getSiteEntry } from "@/lib/sites";
import { addOrder, ORDER_KINDS, type OrderKind } from "@/lib/store";
import { field } from "@/lib/text";

/**
 * Zakładka "Zamów tę stronę" na statycznych demach dla firm (/demo/<firma>.html). Demo ogląda właściciel biura
 * bez logowania, więc formularz jest publiczny: limit zapytań, wymagany e-mail albo telefon, powrót tylko na /demo.
 * Wiadomość trafia do zamówień strony (gdy demo ma stronę w bazie) i do operatorów mailem.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });

  const backRaw = field(form.get("back"), 200).split(/[?#]/)[0];
  const back = /^\/(demo|s)\/[\w./-]+$/.test(backRaw) && !backRaw.includes("..") ? backRaw : "/";
  if (field(form.get("website"), 200)) return seeOther(withQuery(back, { zamowienie: "ok" }, "zamow"));
  if (!hit(`demo-zamowienie:${clientIp(req)}`, 6, 10 * 60_000)) return seeOther(withQuery(back, { zamowienie: "limit" }, "zamow"));

  const slug = field(form.get("slug"), 64);
  const firma = field(form.get("firma"), 120);
  const kindRaw = field(form.get("kind"), 20);
  const kind = (ORDER_KINDS.some((k) => k.id === kindRaw) ? kindRaw : "pytanie") as OrderKind;
  const name = field(form.get("name"), 120);
  const email = field(form.get("email"), 160);
  const phone = field(form.get("phone"), 40);
  const wariant = { jednorazowo: "Jednorazowo (1 999 zł)", abonament: "Abonament (249 zł miesięcznie)" }[field(form.get("billing"), 20)] ?? "";
  const tekst = field(form.get("message"), 3000);
  const message = [wariant ? `Wariant: ${wariant}` : "", tekst].filter(Boolean).join("\n\n");
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const phoneOk = phone.replace(/\D/g, "").length >= 9;
  if ((!emailOk && !phoneOk) || ((kind === "pytanie" || kind === "poprawki") && tekst.length < 3)) {
    return seeOther(withQuery(back, { zamowienie: "blad" }, "zamow"));
  }

  const tresc = [message, phone ? `Telefon: ${phone}` : ""].filter(Boolean).join("\n\n");
  const entry = slug ? await getSiteEntry(slug).catch(() => null) : null;
  if (entry) await addOrder({ slug, kind, name, email, message: tresc });
  const label = ORDER_KINDS.find((k) => k.id === kind)?.label ?? kind;
  const nazwa = entry?.site.company.name || firma || slug || "demo";
  await notifyOperators(
    `${label} (demo): ${nazwa}`,
    `Wiadomość z dema ${back} (${nazwa}).\n\nRodzaj: ${label}\nOd: ${name || "-"} <${email || "-"}>, tel. ${phone || "-"}\n\n${message || "(bez treści)"}`,
  ).catch(() => {});
  return seeOther(withQuery(back, { zamowienie: "ok" }, "zamow"));
}
