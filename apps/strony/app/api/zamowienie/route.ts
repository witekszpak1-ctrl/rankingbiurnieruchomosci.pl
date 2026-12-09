import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { clientIp, hit } from "@/lib/ratelimit";
import { originFrom, siteUrl } from "@/lib/config";
import { notifyOperators } from "@/lib/mail";
import { siteAccess } from "@/lib/panel";
import { addOrder, ORDER_KINDS, type OrderKind } from "@/lib/store";
import { field } from "@/lib/text";

/**
 * Panel "Zamów tę stronę": kupno, pytanie, poprawki albo rezygnacja. Wiadomość zapisujemy przy stronie
 * i wysyłamy powiadomienie operatorom. Na stronie klienta pisać może tylko jej właściciel (albo operator).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });

  const slug = field(form.get("slug"), 64);
  const access = await siteAccess(slug);
  if (!access) return new Response("Nie ma takiej strony", { status: 404 });
  if (!access.manage) return new Response("Zaloguj się, żeby pisać w sprawie tej strony", { status: 403 });
  const site = access.entry.site;
  const back = safeBack(form.get("back"), `/s/${slug}`);

  if (!hit(`zamowienie:${clientIp(req)}`, 6, 10 * 60_000)) return seeOther(withQuery(back, { zamowienie: "limit" }, "zamow"));

  const kindRaw = field(form.get("kind"), 20);
  const kind = (ORDER_KINDS.some((k) => k.id === kindRaw) ? kindRaw : "pytanie") as OrderKind;
  const wariant = { jednorazowo: "Jednorazowo (1 999 zł)", abonament: "Abonament (249 zł miesięcznie)" }[field(form.get("billing"), 20)] ?? "";
  const tekst = field(form.get("message"), 3000);
  const message = [wariant ? `Wariant: ${wariant}` : "", tekst].filter(Boolean).join("\n\n");
  const name = field(form.get("name"), 120);
  const email = field(form.get("email"), 160);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const needsText = kind === "pytanie" || kind === "poprawki";
  if (!emailOk || (needsText && tekst.length < 3)) return seeOther(withQuery(back, { zamowienie: "blad" }, "zamow"));

  await addOrder({ slug, kind, name, email, message });
  const label = ORDER_KINDS.find((k) => k.id === kind)?.label ?? kind;
  await notifyOperators(
    `${label}: ${site.company.name}`,
    `Wiadomość w panelu strony ${site.company.name} (${access.entry.demo ? "demo" : "strona klienta"}).\n\nRodzaj: ${label}\nOd: ${name || "-"} <${email}>\n\n${message || "(bez treści)"}\n\nStrona: ${siteUrl(originFrom(req), slug)}`,
  ).catch(() => {});
  return seeOther(withQuery(back, { zamowienie: "ok" }, "zamow"));
}
