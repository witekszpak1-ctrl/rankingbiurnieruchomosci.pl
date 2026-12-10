import { qualifyText } from "@/lib/aplikacje";
import { configText } from "@/lib/aplikacje-moduly";
import { APPS_PACKAGES } from "@/lib/pakiety";
import { originFrom } from "@/lib/config";
import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { notifyOperators } from "@/lib/mail";
import { clientIp, hit } from "@/lib/ratelimit";
import { addInquiry } from "@/lib/store";
import { field } from "@/lib/text";

const ANCHOR = "zapytaj";
/** Produkty z formularza na nowych stronach (components/fly/AskForm.tsx). Do zapytania trafia tylko nazwa z tej listy. */
const PRODUCTS: Record<string, string> = { aplikacja: "Aplikacja dla firmy", "strona-3d": "Strona 3D", strona: "Strona z panelem", "nie-wiem": "Jeszcze nie wiem" };
const LANGS = new Set(["pl", "en", "de"]);

/**
 * Formularz "Powiedz nam, czego potrzebujesz" ze strony /aplikacje i z nowych stron sprzedażowych (pole "back" = adres powrotu,
 * "produkt" i "jezyk" dopisujemy do treści zapytania). Zapisujemy zapytanie i powiadamiamy operatorów.
 * Pole "website" to pułapka na boty (ukryte przed ludźmi): gdy jest wypełnione, udajemy sukces i nic nie zapisujemy.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const BACK = safeBack(form.get("back"), "/aplikacje");
  if (field(form.get("website"), 200)) return seeOther(withQuery(BACK, { zapytanie: "ok" }, ANCHOR));
  if (!hit(`aplikacja:${clientIp(req)}`, 5, 15 * 60_000)) return seeOther(withQuery(BACK, { zapytanie: "limit" }, ANCHOR));

  const story = field(form.get("message"), 4000);
  const qualify = qualifyText((n) => form.getAll(n).map((v) => field(v, 120)));
  // Konfigurator na podstronie aplikacji: do zapytania trafiają tylko moduły z naszej listy i dobrany do nich pakiet.
  const config = form.has("konfigurator") ? configText(form.getAll("modul").map((v) => field(v, 40)), (key) => APPS_PACKAGES.find((p) => p.key === key)?.name ?? key, field(form.get("branza"), 20), field(form.get("branza_inna"), 80)) : "";
  const chat = field(form.get("rozmowa"), 6000);
  const name = field(form.get("name"), 120);
  const company = field(form.get("company"), 160);
  const email = field(form.get("email"), 160);
  const phone = field(form.get("phone"), 40);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  // Wystarczy opis, wybrany problem z listy (pytania kwalifikacyjne) albo konfiguracja z konfiguratora.
  const product = PRODUCTS[field(form.get("produkt"), 20)] ?? "";
  const lang = field(form.get("jezyk"), 2);
  const source = [product && `Produkt: ${product}`, LANGS.has(lang) && `Język strony: ${lang}`, form.has("back") && `Strona: ${BACK}`].filter(Boolean).join("\n");
  const message = [source, config, qualify, story && `Opis:\n${story}`, chat && `Rozmowa z asystentem AI na stronie:\n${chat}`].filter(Boolean).join("\n\n");
  if ((story.length < 10 && !form.getAll("problem").length && !config) || !name || !emailOk) return seeOther(withQuery(BACK, { zapytanie: "blad" }, ANCHOR));

  await addInquiry({ name, company, email, phone, message });
  await notifyOperators(
    `Zapytanie${product ? ` (${product})` : " o aplikację"}: ${company || name}`,
    `Nowe zapytanie ze strony flyilo.\n\nOd: ${name}${company ? `, ${company}` : ""} <${email}>\nTelefon: ${phone || "-"}\n\n${message}\n\nWszystkie zapytania: ${originFrom(req)}/admin/zapytania`,
  ).catch(() => {});
  return seeOther(withQuery(BACK, { zapytanie: "ok" }, ANCHOR));
}
