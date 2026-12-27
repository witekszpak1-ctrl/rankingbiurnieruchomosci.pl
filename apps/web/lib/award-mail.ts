/**
 * Jednorazowe maile do laureatów Wyróżnień (pierwsza trójka w mieście): wybór adresatów, wybór adresu i treść.
 * Czyste funkcje bez bazy i sieci (testy: tests/award-mail.test.ts). Dane z bazy składa lib/award-mail-repo.ts.
 *
 * Zasady (decyzja właściciela z 3.12.2026): tylko portal biur nieruchomości, najwyżej 30 maili dziennie, jedna wiadomość
 * na firmę i na adres, na zawsze. Treść to informacja o miejscu w rankingu, źródle danych i sposobie poprawienia albo
 * usunięcia wpisu (art. 14 RODO), bez oferty handlowej i bez zachęt do korzystania z innych usług.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

import type { CityLeaders, RankableCard } from "./awards";

export const AWARD_MAIL_DAILY_LIMIT = 30;
export const AWARD_MAIL_PORTAL = "nieruchomosci";

export type ContactEmail = { brandId: string; email: string; emailKind: string | null; mxOk: boolean | null };

export type AwardCard = RankableCard & { brandId: string; host: string | null };

export type Recipient = {
  brandId: string;
  listingId: string;
  name: string;
  slug: string;
  citySlug: string;
  cityName: string;
  /** Liczba biur w rankingu miasta. */
  cityCount: number;
  place: number;
  score: number;
  email: string;
};

export type SkipReason = "no_email" | "suppressed" | "removal" | "email_taken" | "already_sent";

export const SKIP_LABEL: Record<SkipReason, string> = {
  no_email: "brak firmowego adresu e-mail",
  suppressed: "adres wypisany albo zablokowany",
  removal: "firma prosiła o usunięcie wpisu",
  email_taken: "ten sam adres ma inna firma z listy",
  already_sent: "mail już wysłany",
};

export type Skipped = Omit<Recipient, "email"> & { email: string | null; reason: SkipReason };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const ROLE_LOCAL = /^(biuro|kontakt|info|office|sekretariat|recepcja|hello|nieruchomosci|agencja|firma|mail)\d*$/i;

export function normEmail(email: string): string {
  return email.trim().toLowerCase();
}

function bareHost(host: string | null): string | null {
  return host ? host.toLowerCase().replace(/^www\./, "") : null;
}

/**
 * Najlepszy adres firmy: tylko z działającą domeną poczty (mx_ok nie false), najpierw adres w domenie strony firmy,
 * potem adres ogólny (biuro@, kontakt@...), potem kolejność z bazy. Osobistych adresów robot nie zapisuje.
 */
export function pickAwardEmail(contacts: ContactEmail[], host: string | null): string | null {
  const site = bareHost(host);
  let best: { email: string; score: number } | null = null;
  for (const c of contacts) {
    const email = c.email.trim();
    if (!EMAIL_RE.test(email) || c.mxOk === false) continue;
    const [local, domain] = normEmail(email).split("@");
    let score = 0;
    if (site && (domain === site || domain.endsWith(`.${site}`) || site.endsWith(`.${domain}`))) score += 2;
    if (ROLE_LOCAL.test(local) || c.emailKind === "role") score += 1;
    if (!best || score > best.score) best = { email, score };
  }
  return best?.email ?? null;
}

export type QueueInput = {
  leaders: CityLeaders<AwardCard>[];
  contacts: ContactEmail[];
  /** Adresy z listy "nie pisać" (znormalizowane). */
  suppressed: Set<string>;
  /** Firmy, które prosiły o usunięcie wpisu. */
  removalBrands: Set<string>;
  /** Firmy i adresy, do których mail już poszedł. */
  sentBrands: Set<string>;
  sentEmails: Set<string>;
};

/**
 * Kolejka wysyłki: każda firma raz (najlepsze miejsce, przy remisie większe miasto), najpierw 1. miejsca, potem 2. i 3.,
 * w każdej grupie od największych miast. Pominięci z powodem, żeby w panelu było widać, czemu ktoś nie dostanie maila.
 */
export function buildAwardQueue(input: QueueInput): { queue: Recipient[]; skipped: Skipped[] } {
  const best = new Map<string, Omit<Recipient, "email"> & { host: string | null; order: number }>();
  let order = 0;
  for (const city of input.leaders) {
    for (const l of city.leaders) {
      if (!l.slug) continue;
      const current = best.get(l.brandId);
      const candidate = {
        brandId: l.brandId,
        listingId: l.listingId,
        name: l.name,
        slug: l.slug,
        citySlug: city.citySlug,
        cityName: city.cityName,
        cityCount: city.count,
        place: l.position,
        score: l.score,
        host: l.host,
        order: order++,
      };
      if (!current || candidate.place < current.place) best.set(l.brandId, candidate);
    }
  }
  const byBrand = new Map<string, ContactEmail[]>();
  for (const c of input.contacts) (byBrand.get(c.brandId) ?? byBrand.set(c.brandId, []).get(c.brandId)!).push(c);

  const ordered = [...best.values()].sort((a, b) => a.place - b.place || a.order - b.order);
  const queue: Recipient[] = [];
  const skipped: Skipped[] = [];
  const taken = new Set(input.sentEmails);
  for (const { host: _h, order: _o, ...r } of ordered) {
    const email = pickAwardEmail(byBrand.get(r.brandId) ?? [], _h);
    const skip = (reason: SkipReason) => skipped.push({ ...r, email, reason });
    if (input.sentBrands.has(r.brandId)) skip("already_sent");
    else if (input.removalBrands.has(r.brandId)) skip("removal");
    else if (!email) skip("no_email");
    else if (input.suppressed.has(normEmail(email))) skip("suppressed");
    else if (taken.has(normEmail(email))) skip("email_taken");
    else {
      taken.add(normEmail(email));
      queue.push({ ...r, email });
    }
  }
  return { queue, skipped };
}

// ----------------------------------------------------------------------------- czy biuro jest w tym mieście

export type CityProof = "rejestr" | "adres" | "mapy";

/** Dowód, że firma jest w mieście: siedziba z rejestru, adres z kodem pocztowym na jej stronie albo Mapy Google. Sama wzmianka to za mało. */
export function cityProof(city: string, d: { registry: string | null; addresses: string[]; source: string | null }): CityProof | null {
  const fold = (s: string) => s.toLocaleLowerCase("pl").replace(/\s+/g, " ").trim();
  const name = fold(city);
  if (d.registry && fold(d.registry) === name) return "rejestr";
  // Po nazwie nie może iść dalszy ciąg innej nazwy: "Dąbrowa" to nie "Dąbrowa Górnicza".
  const other = /^([\p{L}-]| (?!(?:Polska|Ul|Al|Os|Pl|Tel)\b)\p{Lu}\p{Ll})/u;
  const after = d.addresses.map((a) => a.replace(/\s+/g, " ")).flatMap((a) => [...a.matchAll(/\b\d{2}-\d{3}[ ,]+/g)].map((m) => a.slice(m.index + m[0].length)));
  if (after.some((t) => fold(t).startsWith(name) && !other.test(t.slice(name.length)))) return "adres";
  return d.source === "mapy" ? "mapy" : null;
}

// ----------------------------------------------------------------------------- link "Nie chcę wiadomości"

function b64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Podpis adresu w linku wypisania (HMAC-SHA-256 z tajnego klucza panelu), żeby nikt nie wypisał cudzego adresu. */
export function unsubscribeToken(email: string, secret: string): string {
  return b64url(createHmac("sha256", secret).update(`wypisz:${normEmail(email)}`).digest()).slice(0, 32);
}

export function verifyUnsubscribe(email: string, token: string, secret: string): boolean {
  const expected = Buffer.from(unsubscribeToken(email, secret));
  const got = Buffer.from(token);
  return expected.length === got.length && timingSafeEqual(expected, got);
}

export function unsubscribeUrl(siteUrl: string, email: string, secret: string): string {
  const e = b64url(Buffer.from(normEmail(email), "utf8"));
  return `${siteUrl}/wypisz?e=${e}&t=${unsubscribeToken(email, secret)}`;
}

/** Adres z parametru e linku wypisania (null, gdy parametr jest uszkodzony). */
export function decodeUnsubscribeEmail(e: string | null | undefined): string | null {
  if (!e || e.length > 400) return null;
  try {
    const email = Buffer.from(e.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    return EMAIL_RE.test(email) ? normEmail(email) : null;
  } catch {
    return null;
  }
}

// ----------------------------------------------------------------------------- treść

export type MailContext = {
  siteUrl: string;
  /** "w Krakowie" albo "w miejscowości X" (lib/cities.ts inCity). */
  inCity: string;
  /** Data stanu rankingu, np. "3 grudnia 2026". */
  date: string;
  edition: number;
  operatorName: string | null;
  operatorAddress: string | null;
  unsubscribeUrl: string;
};

export type AwardMail = { subject: string; text: string };

/** Zwykły tekst, bez śledzenia otwarć i bez skracaczy linków. Bez długich myślników (zasada repo). */
export function awardMailContent(r: Recipient, ctx: MailContext): AwardMail {
  const host = ctx.siteUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const profile = `${ctx.siteUrl}/${r.citySlug}/${r.slug}`;
  const subject = `Wyróżnienie ${ctx.edition}: ${r.name}, ${r.place}. miejsce w rankingu biur nieruchomości ${ctx.inCity}`;
  const admin = [ctx.operatorName, ctx.operatorAddress].filter(Boolean).join(", ");
  const text = [
    "Dzień dobry,",
    "",
    `${r.name} zajmuje ${r.place}. miejsce wśród ${r.cityCount} biur nieruchomości ${ctx.inCity} w rankingu ${host} (stan na ${ctx.date}).`,
    "",
    `Profil i wynik: ${profile}`,
    `Jak liczymy ranking: ${ctx.siteUrl}/metodologia`,
    "",
    "Ranking tworzymy z publicznych danych: strony internetowej biura, rejestrów KRS i VAT oraz opinii Google. Miejsca w rankingu nie można kupić.",
    "",
    `Jeśli dane w profilu są nieaktualne albo nie chcą Państwo być w rankingu, wystarczy odpisać na tę wiadomość albo skorzystać z formularza: ${ctx.siteUrl}/dla-firm`,
    `Informacje o przetwarzaniu danych: ${ctx.siteUrl}/polityka-prywatnosci`,
    "",
    `To jednorazowa wiadomość, kolejnych nie wyślemy. Jeśli nie chcą Państwo żadnych wiadomości od nas: ${ctx.unsubscribeUrl}`,
    "",
    "Pozdrawiamy",
    `Redakcja ${host}`,
    ...(admin ? [`Administrator serwisu: ${admin}`] : []),
  ].join("\n");
  return { subject, text };
}
