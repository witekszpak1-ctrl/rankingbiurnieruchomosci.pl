/** Zgłoszenia ze strony /dla-firm (korekta, usunięcie wpisu, inne): walidacja i dostęp do bazy. */

import { requestScope } from "./admin-scope";
import { isUndefinedColumn } from "./analytics";
import { query } from "./db";
import { verticalIdSql, verticalSlug } from "./vertical-scope";

export const REQUEST_KINDS = ["correction", "removal", "other"] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

export const REQUEST_STATUSES = ["new", "in_progress", "done", "rejected"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const KIND_LABEL: Record<RequestKind, string> = {
  correction: "Korekta danych",
  removal: "Usunięcie wpisu",
  other: "Inna sprawa (także dane osobowe)",
};

export const STATUS_LABEL: Record<RequestStatus, string> = {
  new: "nowe",
  in_progress: "w toku",
  done: "załatwione",
  rejected: "odrzucone",
};

/** Limity przeciw zalewaniu formularza: globalnie i z jednego adresu e-mail, na godzinę. */
export const LIMIT_PER_HOUR = 20;
export const LIMIT_PER_EMAIL_PER_HOUR = 3;

export function isValidNip(nip: string): boolean {
  if (!/^\d{10}$/.test(nip)) return false;
  const weights = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  const sum = weights.reduce((acc, w, i) => acc + w * Number(nip[i]), 0);
  const control = sum % 11;
  return control !== 10 && control === Number(nip[9]);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Z którego profilu wysłano formularz „Dla firm” (Witek 1.01.2027: „wystarczy, że będziemy wiedzieć, z którego formularza został
 * wysłany”). Ustalamy to sami, nadawca niczego nie podaje. Zapis to pierwsza linia treści, bo tabela requests nie ma na to
 * kolumny. Czyta ją skrzynka AI Stats: apps/geo/lib/zgloszenia.ts (splitMessage).
 */
export const PROFILE_PREFIX = "Dotyczy profilu: ";
/** Baza przyjmuje 2000 znaków razem z linią o profilu. */
export const MESSAGE_MAX = 1700;

const PROFILE_PATH = /^\/([a-z0-9-]{1,90})\/([a-z0-9-]{1,90})$/;

/** Ścieżka profilu: z linku (?profil=/miasto/firma), a bez niego ze strony, z której ktoś przeszedł do formularza. */
export function profilePath(profil: unknown, referer: string | null, siteUrl: string): string | null {
  if (typeof profil === "string" && PROFILE_PATH.test(profil)) return profil;
  try {
    const from = new URL(referer ?? "");
    return from.host === new URL(siteUrl).host && PROFILE_PATH.test(from.pathname) ? from.pathname : null;
  } catch {
    return null;
  }
}

/** Profil z bazy, więc adres innej podstrony (np. wpisu bloga) albo zmyślony nie przejdzie. */
export async function findProfile(path: string | null): Promise<{ name: string; path: string } | null> {
  const m = path?.match(PROFILE_PATH);
  if (!m) return null;
  const rows = await query<{ name: string }>(
    `select b.name from listings l join brands b on b.id = l.brand_id join cities c on c.id = l.city_id
      where c.slug = $1 and l.slug = $2 and l.status = 'published' and l.vertical_id = ${verticalIdSql()} limit 1`,
    [m[1], m[2]],
  );
  return rows[0] ? { name: rows[0].name, path: m[0] } : null;
}

export const withProfile = (message: string, url: string | null) => (url ? `${PROFILE_PREFIX}${url}\n\n${message}` : message);

export type RequestInput = { kind: RequestKind; nip: string | null; email: string; message: string };
export type ErrorCode = "kind" | "nip" | "email" | "message";
export type Validation = { ok: true; value: RequestInput } | { ok: false; code: ErrorCode };

export function validateRequestInput(raw: {
  kind?: unknown;
  nip?: unknown;
  email?: unknown;
  message?: unknown;
}): Validation {
  const kind = String(raw.kind ?? "");
  if (!(REQUEST_KINDS as readonly string[]).includes(kind)) return { ok: false, code: "kind" };

  const nip = String(raw.nip ?? "").replace(/[\s-]/g, "");
  if (nip && !isValidNip(nip)) return { ok: false, code: "nip" };

  const email = String(raw.email ?? "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) return { ok: false, code: "email" };

  const message = String(raw.message ?? "").replace(/\r\n/g, "\n").trim();
  if (message.length < 10 || message.length > MESSAGE_MAX) return { ok: false, code: "message" };

  return { ok: true, value: { kind: kind as RequestKind, nip: nip || null, email, message } };
}

export async function countRecentRequests(email: string): Promise<{ total: number; byEmail: number }> {
  const rows = await query<{ total: number; byEmail: number }>(
    `select count(*)::int as total, (count(*) filter (where requester_email = $1))::int as "byEmail"
     from requests where created_at > now() - interval '1 hour'`,
    [email],
  );
  return rows[0] ?? { total: 0, byEmail: 0 };
}

/** Zapisuje wiadomość z nazwą portalu, żeby skrzynka w AI Stats wiedziała, skąd przyszła. */
export async function insertRequest(value: RequestInput): Promise<void> {
  const values = [value.kind, value.nip, value.email, value.message];
  try {
    await query(`insert into requests (kind, nip, requester_email, message, portal) values ($1, $2, $3, $4, $5)`, [...values, verticalSlug()]);
  } catch (error) {
    // Migracja 0026 jeszcze niezastosowana: zgłoszenie jest ważniejsze niż nazwa portalu, więc zapisujemy je bez niej.
    if (!isUndefinedColumn(error)) throw error;
    await query(`insert into requests (kind, nip, requester_email, message) values ($1, $2, $3, $4)`, values);
  }
}

export type RequestRow = {
  id: string;
  kind: RequestKind;
  nip: string | null;
  email: string;
  message: string;
  status: RequestStatus;
  adminNote: string | null;
  handledBy: string | null;
  handledAt: Date | null;
  createdAt: Date;
};

export async function listRequests(status: string): Promise<RequestRow[]> {
  return query<RequestRow>(
    `select id, kind, nip, requester_email as email, message, status, admin_note as "adminNote",
            handled_by as "handledBy", handled_at as "handledAt", created_at as "createdAt"
     from requests rq where ($1::text = '' or status = $1) and ${requestScope("rq")}
     order by (status = 'new') desc, created_at desc limit 200`,
    [status],
  );
}

/** Liczba nowych zgłoszeń do panelu. Gdy tabeli jeszcze nie ma (migracja niezastosowana), zwraca 0. */
export async function countNewRequests(): Promise<number> {
  try {
    const rows = await query<{ n: number }>(`select count(*)::int as n from requests rq where status = 'new' and ${requestScope("rq")}`);
    return rows[0]?.n ?? 0;
  } catch {
    return 0;
  }
}
