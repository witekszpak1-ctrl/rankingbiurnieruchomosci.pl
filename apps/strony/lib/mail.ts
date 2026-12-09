import { key, mailReady, operators, smtpConfig } from "./config";
import { BRAND, PLANS, planAmount, RATY, READY_IN } from "./landing";
import { loadSettings } from "./settings";
import { smtpSend } from "./smtp";
import { addMail, listMails, type Mail } from "./store";

/**
 * Wysyłka maili przez SMTP (lib/smtp.ts, bez dodatkowych pakietów), gdy są SMTP_HOST, SMTP_USER, SMTP_PASS i MAIL_FROM (panel albo serwer).
 * Każdy mail trafia też do skrzynki w panelu operatora. Bez ustawień nic nie wychodzi na zewnątrz: mail ma status
 * "testowy" i widać go tylko w panelu (lokalnie także kod logowania na stronie).
 */

type Outgoing = { to: string; subject: string; text: string; tag: string; unsubscribe?: string; html?: string };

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

/**
 * Mail do firmy w wersji HTML (Witek 9.12.2026: "ładny, czysty, nowoczesny, z cieniami, boksy"). Ta sama treść co tekst.
 * Tabele i style w linii (Gmail, Outlook, Apple Mail); cienie i zaokrąglenia tam, gdzie program je obsługuje.
 */
function firmHtml(o: { name: string; city: string; url: string; panel: string; days: number; unsubscribe: string }): string {
  const e = escapeHtml;
  const zl = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} zł`;
  const p0 = PLANS[0];
  const F = "font-family:'Segoe UI',Helvetica,Arial,sans-serif";
  const card = "background:#ffffff;border:1px solid #e6e9f2;border-radius:18px;box-shadow:0 18px 40px -22px rgba(15,23,42,.35)";
  const box = (ico: string, t: string, d: string) =>
    `<td class="c3" width="33%" valign="top" style="padding:6px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f8fc;border:1px solid #e6e9f2;border-radius:14px;box-shadow:0 8px 18px -12px rgba(15,23,42,.25)"><tr><td style="padding:16px 14px;${F}"><div style="font-size:22px;line-height:1">${ico}</div><div style="margin-top:8px;font-size:14px;font-weight:700;color:#0b1220">${t}</div><div style="margin-top:3px;font-size:12.5px;line-height:1.45;color:#5b6274">${d}</div></td></tr></table></td>`;
  const price = (top: string, big: string, small: string, on: boolean) =>
    `<td width="50%" valign="top" style="padding:6px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${on ? "#eef4ff" : "#ffffff"};border:2px solid ${on ? "#2563eb" : "#e6e9f2"};border-radius:16px;box-shadow:0 12px 26px -18px rgba(37,99,235,.7)"><tr><td style="padding:16px;${F}"><div style="font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#64748b">${top}</div><div style="margin-top:4px;font-size:24px;font-weight:800;color:#0b1220;white-space:nowrap">${big}</div><div style="margin-top:4px;font-size:12.5px;line-height:1.4;color:#475569">${small}</div></td></tr></table></td>`;
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Nowa strona dla ${e(o.name)}</title><style>@media (max-width:480px){.c3{display:block!important;width:100%!important;box-sizing:border-box}}</style></head>
<body style="margin:0;padding:0;background:#eef1f8">
<div style="display:none;max-height:0;overflow:hidden">Przygotowaliśmy bezpłatnie nową stronę dla ${e(o.name)}. Zobacz podgląd.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef1f8"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px">
<tr><td style="padding:0 6px 16px;${F};font-size:24px;font-weight:800;letter-spacing:-.02em;color:#0b1220">flyilo<span style="color:#2563eb">.</span></td></tr>
<tr><td style="${card};padding:0;overflow:hidden">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td bgcolor="#1e1b4b" style="background:#1e1b4b;background-image:linear-gradient(120deg,#0b1220,#1e1b4b 55%,#4c1d95);border-radius:18px 18px 0 0;padding:30px 28px;${F}">
    <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(34,197,94,.18);border:1px solid rgba(134,239,172,.6);color:#86efac;font-size:12px;font-weight:700">&#10022; Przyjazna Google i AI</span>
    <h1 style="margin:14px 0 0;font-size:26px;line-height:1.25;font-weight:800;color:#ffffff">Nowa strona dla ${e(o.name)} jest gotowa do obejrzenia</h1>
  </td></tr></table>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:26px 28px 8px;${F};font-size:15.5px;line-height:1.6;color:#1f2937">
    <p style="margin:0 0 12px">Dzień dobry,</p>
    <p style="margin:0">przygotowaliśmy bezpłatnie nową stronę internetową dla ${e(o.name)}${o.city ? ` (${e(o.city)})` : ""}. Powstała na podstawie Państwa obecnej strony i ofert.</p>
  </td></tr>
  <tr><td align="center" style="padding:20px 28px 6px">
    <a href="${e(o.url)}" style="display:inline-block;padding:16px 34px;border-radius:999px;background:#16a34a;color:#ffffff;text-decoration:none;${F};font-size:17px;font-weight:800;box-shadow:0 14px 26px -12px rgba(22,163,74,.9)">Zobacz podgląd strony &rarr;</a>
    <div style="margin-top:10px;${F};font-size:12.5px;color:#64748b"><a href="${e(o.url)}" style="color:#64748b">${e(o.url.replace(/^https?:\/\//, ""))}</a></div>
  </td></tr>
  <tr><td style="padding:16px 22px 4px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
    ${box("&#9889;", "Szybka", "Ładuje się szybko, także na słabym internecie.")}
    ${box("&#128241;", "Czytelna na telefonie", "Wygodna tam, gdzie klienci szukają najczęściej.")}
    ${box("&#10022;", "Google i AI", "Łatwo ją polecają Google i asystenci AI (ChatGPT, Gemini).")}
  </tr></table></td></tr>
  <tr><td style="padding:14px 28px 4px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:14px"><tr><td style="padding:16px 18px;${F};font-size:14.5px;line-height:1.55;color:#14532d">
    <b style="color:#0b1220">Własny panel strony:</b> zapytania od klientów, oferty, blog i czat AI. Do panelu logują się Państwo kodem wysłanym na ten adres e-mail.<br><a href="${e(o.panel)}" style="color:#15803d;font-weight:700">Otwórz panel &rarr;</a>
  </td></tr></table></td></tr>
  <tr><td style="padding:18px 22px 4px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
    ${price("Kup jednorazowo", zl(p0.price), "brutto, bez dodatkowych opłat miesięcznych", true)}
    ${price("Kup na raty", `${RATY} &times; ${zl(p0.monthly)}`, `brutto, po ${RATY} miesiącach koniec płatności`, false)}
  </tr></table></td></tr>
  <tr><td style="padding:14px 28px 28px;${F};font-size:14.5px;line-height:1.6;color:#334155">
    <p style="margin:0 0 12px">Podgląd jest bezpłatny przez ${o.days} dni i do niczego nie zobowiązuje. Chętnie wprowadzimy poprawki - wystarczy odpisać na tego maila.</p>
    <p style="margin:0">Pozdrawiamy<br><b style="color:#0b1220">Zespół ${e(BRAND.name)}</b></p>
  </td></tr></table>
</td></tr>
<tr><td align="center" style="padding:18px 10px;${F};font-size:12px;line-height:1.5;color:#8a91a5">Nie chcą Państwo więcej wiadomości od nas? <a href="${e(o.unsubscribe)}" style="color:#8a91a5">Wypisz się</a></td></tr>
</table></td></tr></table></body></html>`;
}

async function sendViaSmtp(m: Outgoing): Promise<{ ok: true } | { ok: false; error: string }> {
  const cfg = smtpConfig();
  if (!cfg) return { ok: false, error: "Brak ustawień SMTP" };
  try {
    await smtpSend(cfg, { from: key("MAIL_FROM"), to: m.to, subject: m.subject, text: m.text, html: m.html ?? toHtml(m.text), unsubscribe: m.unsubscribe });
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
    html: firmHtml({ name, city, url, panel: `${url}/panel`, days, unsubscribe }),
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
