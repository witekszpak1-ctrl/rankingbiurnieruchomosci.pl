import type { Source } from "./zgloszenia";

/**
 * Poczta portali (/admin/poczta, decyzja Witka 1.01.2027): każdy portal pisze ze swojego adresu, a zarządzamy tym tutaj.
 * Wszystkie adresy trafiają do jednej skrzynki, więc jest jedno hasło (Ustawienia, „Poczta portali”).
 * Tu czyste funkcje: adresy, treść potwierdzeń, rozpoznanie portalu. Baza: poczta-repo.ts, serwer poczty: poczta-serwer.ts.
 */

export const POCZTA_SECRET = "poczta";

export type PortalMail = { slug: string; name: string; domain: string };

/** Portal biur miał już swój adres, podany na stronie i w ponad stu wysłanych mailach. Reszta ma kontakt@. */
const LOCAL: Record<string, string> = { nieruchomosci: "info" };

export const portalAddress = (p: Pick<PortalMail, "slug" | "domain">) => `${LOCAL[p.slug] ?? "kontakt"}@${p.domain}`;
export const portalFrom = (p: PortalMail) => `${p.domain} <${portalAddress(p)}>`;

const signature = (p: PortalMail) => `Pozdrawiamy\n${p.domain}\n${portalAddress(p)}`;

/** Podpis portalu pod treścią pisaną ręcznie. */
export const withSignature = (p: PortalMail, text: string) => `${text.trim()}\n\n${signature(p)}`;

/** Treść potwierdzeń zmieniamy tylko za zgodą Witka. Celowo bez tekstu wpisanego w formularzu, żeby nikt nie rozsyłał przez nas swoich treści. */
export function confirmation(p: PortalMail, source: Source, firm: string | null): { subject: string; text: string } {
  const more = "Jeśli chcesz coś dodać, odpowiedz na tę wiadomość.";
  const of = firm ? ` ${firm}` : "";
  const t = {
    leads: {
      subject: firm ? `Twoje zapytanie do ${firm}` : "Twoje zapytanie",
      body: `Dziękujemy za zapytanie do firmy${of} wysłane przez ${p.domain}. Otrzymaliśmy je i zapisaliśmy.`,
    },
    claims: {
      subject: `Zgłoszenie firmy${of}`,
      body: `Dziękujemy za zgłoszenie dotyczące firmy${of} w serwisie ${p.domain}. Sprawdzimy je i odpowiemy na ten adres e-mail.`,
    },
    requests: {
      subject: "Otrzymaliśmy Twoją wiadomość",
      body: `Dziękujemy za wiadomość wysłaną przez ${p.domain}. Odpowiemy na ten adres e-mail.`,
    },
  }[source];
  return { subject: t.subject.slice(0, 200), text: withSignature(p, `Dzień dobry,\n\n${t.body}\n\n${more}`) };
}

/**
 * Portal, do którego przyszedł mail: po domenie w adresach odbiorcy (Do, DW i nagłówki przekierowania).
 * Liczy się kolejność adresów, bo nagłówki przekierowania zawsze mają też wspólną skrzynkę (info@ portalu biur).
 */
export function portalOf(recipients: string[], portals: PortalMail[]): PortalMail | null {
  const domains = recipients.flatMap((r) => [...r.toLowerCase().matchAll(/@([a-z0-9.-]+)/g)].map((m) => m[1]));
  for (const d of domains) {
    const portal = portals.find((p) => p.domain.toLowerCase() === d);
    if (portal) return portal;
  }
  return null;
}

/** Zwroty, autoodpowiedzi i raporty: zapisujemy, ale nie liczą się jako czekające i nie powiadamiają. */
export function isAutomatic(m: { from: string; subject: string; autoSubmitted?: string | null }): boolean {
  if (m.autoSubmitted && m.autoSubmitted.toLowerCase() !== "no") return true;
  return /^(mailer-daemon|postmaster|no-?reply|noreply|dmarc[\w.-]*|bounce[\w.+-]*)@/i.test(m.from) || /^report domain:/i.test(m.subject);
}

export const replySubject = (s: string) => (/^(re|odp)\s*:/i.test(s) ? s : `Re: ${s}`).slice(0, 300);

/** Sekret „poczta” w postaci login:hasło (hasło może mieć dwukropek). */
export function parseLogin(v: string | null): { user: string; pass: string } | null {
  const i = v?.indexOf(":") ?? -1;
  return v && i > 0 && i < v.length - 1 ? { user: v.slice(0, i), pass: v.slice(i + 1) } : null;
}
