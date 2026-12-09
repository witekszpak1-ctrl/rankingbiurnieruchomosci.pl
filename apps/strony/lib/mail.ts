import { key, mailReady, operators, smtpConfig } from "./config";
import { BRAND, PLANS, planAmount, READY_IN } from "./landing";
import { loadSettings } from "./settings";
import { smtpSend } from "./smtp";
import { addMail, listMails, type Mail } from "./store";

/**
 * Wysyłka maili przez SMTP (lib/smtp.ts, bez dodatkowych pakietów), gdy są SMTP_HOST, SMTP_USER, SMTP_PASS i MAIL_FROM (panel albo serwer).
 * Każdy mail trafia też do skrzynki w panelu operatora. Bez ustawień nic nie wychodzi na zewnątrz: mail ma status
 * "testowy" i widać go tylko w panelu (lokalnie także kod logowania na stronie).
 */

type Outgoing = { to: string; subject: string; text: string; tag: string; unsubscribe?: string };

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Prosty HTML z tekstu: akapity, linki klikalne, jeden kolor przycisku. */
function toHtml(text: string): string {
  const paras = text.split(/\n{2,}/).map((p) => {
    const safe = escapeHtml(p).replace(/\n/g, "<br>");
    return `<p style="margin:0 0 14px">${safe.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#2620ff">$1</a>')}</p>`;
  });
  return `<!doctype html><html><body style="margin:0;background:#eef3fb;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#0a0a0a;font-size:15px;line-height:1.55"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:14px;padding:28px">${paras.join("")}<p style="margin:22px 0 0;color:#646779;font-size:13px">${escapeHtml(BRAND.name)}</p></div></body></html>`;
}

async function sendViaSmtp(m: Outgoing): Promise<{ ok: true } | { ok: false; error: string }> {
  const cfg = smtpConfig();
  if (!cfg) return { ok: false, error: "Brak ustawień SMTP" };
  try {
    await smtpSend(cfg, { from: key("MAIL_FROM"), to: m.to, subject: m.subject, text: m.text, html: toHtml(m.text), unsubscribe: m.unsubscribe });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: `SMTP: ${(err as Error).message}`.slice(0, 300) };
  }
}

export async function sendMail(m: Outgoing): Promise<Mail> {
  await loadSettings();
  if (!mailReady()) return addMail({ ...m, status: "testowy", error: null });
  const r = await sendViaSmtp(m);
  // Kodu logowania wysłanego naprawdę nie trzymamy w skrzynce panelu (operator nie powinien móc się nim zalogować).
  const text = m.tag === "kod" && r.ok ? m.text.replace(/\b\d{6}\b/g, "••••••") : m.text;
  if (!r.ok) console.error(`[poczta] ${m.tag}: ${r.error}`);
  return addMail({ ...m, text, status: r.ok ? "wyslany" : "blad", error: r.ok ? null : r.error });
}

/** Ten sam mail do każdego operatora (nowe zgłoszenia, płatności, wiadomości od klientów). */
export async function notifyOperators(subject: string, text: string): Promise<void> {
  for (const to of operators()) await sendMail({ to, subject, text, tag: "operator" });
}

/** Lokalny podgląd: ostatni kod testowy wysłany na ten adres (tylko gdy poczta nie jest skonfigurowana). */
export async function lastTestCode(email: string): Promise<string | null> {
  const m = (await listMails(50)).find((x) => x.tag === "kod" && x.to === email && x.status === "testowy");
  return m?.text.match(/\b(\d{6})\b/)?.[1] ?? null;
}

// ---------- Treści maili ----------

export const mails = {
  test: (to: string): Outgoing => ({
    to,
    tag: "probny",
    subject: `Próbny mail - ${BRAND.name}`,
    text: `Dzień dobry,

To próbny mail z panelu ${BRAND.name}. Skoro go widzisz, wysyłka przez SMTP działa: kody logowania, powiadomienia o zgłoszeniach i płatnościach wyjdą z tego samego adresu.`,
  }),

  code: (to: string, code: string, forSite: boolean): Outgoing => ({
    to,
    tag: "kod",
    subject: `Kod: ${code} - ${BRAND.name}`,
    text: `Dzień dobry,

Twój kod to: ${code}

${forSite ? `Wpisz go na stronie analizy, a zaczniemy robić Twoją nową stronę. Będzie gotowa ${READY_IN}, link wyślemy e-mailem.` : "Wpisz go na stronie logowania."} Kod jest ważny 10 minut.

Jeśli to nie Ty, zignoruj tę wiadomość.`,
  }),

  siteReady: (to: string, name: string, url: string, panel: string, days: number): Outgoing => ({
    to,
    tag: "strona-gotowa",
    subject: `Twoja nowa strona jest gotowa - ${name}`,
    text: `Dzień dobry,

Nowa strona dla ${name} jest gotowa. Zobacz ją tutaj:
${url}

Panel admina (leady, CRM, czat AI, blog, frazy):
${panel}

Do panelu logujesz się kodem z maila wysłanym na ten adres. Podgląd jest bezpłatny przez ${days} dni. Jeśli strona Ci się podoba, kupisz ją w panelu: ${planAmount(PLANS[0], "jednorazowo")} albo ${planAmount(PLANS[0], "abonament")} w abonamencie. Chcesz coś zmienić? Napisz w panelu w zakładce "Zamów tę stronę", poprawimy.`,
  }),

  /** Do firmy z bazy (ranking), która stronę dostaje bez zamówienia. Treść do akceptacji Witka (9.12). */
  siteForFirm: (to: string, name: string, city: string, url: string, days: number, unsubscribe: string): Outgoing => ({
    to,
    tag: "strona-dla-firmy",
    unsubscribe: unsubscribe.replace("/wypisz?", "/api/wypisz?"),
    subject: `Nowa strona dla ${name} - gotowa do obejrzenia`,
    text: `Dzień dobry,

przygotowaliśmy bezpłatnie nową stronę internetową dla ${name}${city ? ` (${city})` : ""}. Powstała na podstawie Państwa obecnej strony i ofert. Jest szybka, czytelna na telefonie i przygotowana tak, żeby Google i asystenci AI (ChatGPT, Gemini) łatwo polecali Państwa biuro.

Podgląd strony:
${url}

Strona ma własny panel: zapytania od klientów, oferty, blog i czat AI. Do panelu logują się Państwo kodem wysłanym na ten adres e-mail:
${url}/panel

Podgląd jest bezpłatny przez ${days} dni i do niczego nie zobowiązuje. Jeśli strona się spodoba, można ją przejąć za ${planAmount(PLANS[0], "jednorazowo")} albo ${planAmount(PLANS[0], "abonament")} (ceny brutto). Chętnie wprowadzimy poprawki - wystarczy odpisać na tego maila.

Pozdrawiamy
Zespół ${BRAND.name}

Nie chcą Państwo więcej wiadomości od nas? Wypisz się: ${unsubscribe}`,
  }),

  paid: (to: string, name: string, panel: string, what: string): Outgoing => ({
    to,
    tag: "platnosc",
    subject: `Dziękujemy za zakup strony - ${name}`,
    text: `Dzień dobry,

Płatność za stronę ${name} doszła. Dziękujemy!${what ? `\nPakiet: ${what}.` : ""}

W ciągu jednego dnia roboczego odezwiemy się w sprawie podpięcia Twojej domeny i ostatnich poprawek. Fakturę dostaniesz na ten adres.

Panel admina: ${panel}`,
  }),

  newLead: (to: string, site: string, who: string, panel: string): Outgoing => ({
    to,
    tag: "nowy-lead",
    subject: `Nowe zapytanie ze strony - ${site}`,
    text: `Dzień dobry,

Na stronie ${site} jest nowe zapytanie od: ${who}.

Szczegóły i dane kontaktowe znajdziesz w panelu, w zakładce Leady:
${panel}/leady`,
  }),
};
