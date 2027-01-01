import { query } from "./db";
import type { PortalMail } from "./poczta";
import type { Source } from "./zgloszenia";

/** Maile portali w bazie: geo.poczta i geo.poczta_stan (db/geo/0021_poczta_portali.sql). Treści nie logujemy. */

export const MIGRATION_0021_HINT = "Poczta portali czeka na migrację bazy db/geo/0021_poczta_portali.sql.";

export type Mail = {
  id: string; portal: string | null; direction: "in" | "out"; kind: "potwierdzenie" | "odpowiedz" | "mail" | "odebrany";
  source: Source | null; sourceId: string | null; messageId: string | null; from: string; fromName: string | null; to: string; subject: string; body: string;
  attachments: { name: string; size: number }[]; status: "sending" | "sent" | "error" | "new" | "read" | "spam"; error: string | null; createdAt: Date;
};
export type MailState = { confirmSince: Date | null; uidValidity: string | null; lastUid: number; lastRun: Date | null; lastOk: Date | null; error: string | null };

const COLS = `id, portal, direction, kind, source, source_id as "sourceId", message_id as "messageId", from_addr as "from", from_name as "fromName",
  to_addr as "to", subject, body, attachments, status, error, created_at as "createdAt"`;

/** Działające portale z własną domeną. */
export async function listMailPortals(): Promise<PortalMail[]> {
  return query<PortalMail>(`select slug, name, lower(domain) as domain from geo.portals where nullif(domain, '') is not null and status <> 'planned' order by sort_order`);
}

export async function mailState(): Promise<MailState> {
  const rows = await query<MailState>(
    `select confirm_since as "confirmSince", uid_validity as "uidValidity", last_uid::int as "lastUid", last_run as "lastRun", last_ok as "lastOk", error from geo.poczta_stan`,
  );
  return rows[0] ?? { confirmSince: null, uidValidity: null, lastUid: 0, lastRun: null, lastOk: null, error: null };
}

/** Klucze maili ze skrzynki, które są już w bazie. */
export async function savedBoxKeys(): Promise<Set<string>> {
  return new Set((await query<{ k: string }>(`select box_key as k from geo.poczta where box_key is not null`)).map((r) => r.k));
}

export async function saveFetchState(s: { uidValidity: string | null; lastUid: number; error: string | null }): Promise<void> {
  await query(
    `update geo.poczta_stan set uid_validity = $1, last_uid = $2, error = $3, last_run = now(), last_ok = case when $3::text is null then now() else last_ok end`,
    [s.uidValidity, s.lastUid, s.error],
  );
}

/** Włączenie liczy się od teraz, więc stare zgłoszenia nie dostaną nagle maila. */
export async function setConfirmations(on: boolean): Promise<void> {
  await query(`update geo.poczta_stan set confirm_since = case when $1 then coalesce(confirm_since, now()) end`, [on]);
}

export type NewMail = {
  portal: string | null; direction: "in" | "out"; kind: Mail["kind"]; source?: Source | null; sourceId?: string | null; boxKey?: string | null; messageId?: string | null;
  from: string; fromName?: string | null; to: string; subject: string; body: string; attachments?: { name: string; size: number }[]; status: Mail["status"]; actor?: string | null; createdAt?: Date;
};

/** Zapis maila. null = już jest (ten sam mail ze skrzynki albo drugie potwierdzenie tego samego zgłoszenia). */
export async function insertMail(m: NewMail): Promise<string | null> {
  const clean = (s: string, max: number) => s.replace(/\u0000/g, "").slice(0, max);
  const rows = await query<{ id: string }>(
    `insert into geo.poczta (portal, direction, kind, source, source_id, box_key, message_id, from_addr, from_name, to_addr, subject, body, attachments, status, actor, created_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,coalesce($16, now())) on conflict do nothing returning id`,
    [m.portal, m.direction, m.kind, m.source ?? null, m.sourceId ?? null, m.boxKey ?? null, m.messageId ? clean(m.messageId, 500) : null, clean(m.from, 320), m.fromName ? clean(m.fromName, 200) : null,
      clean(m.to, 1000), clean(m.subject, 400), clean(m.body, 100_000), JSON.stringify(m.attachments ?? []), m.status, m.actor ?? null, m.createdAt ?? null],
  );
  return rows[0]?.id ?? null;
}

export async function markSent(id: string, messageId: string | null, error: string | null): Promise<void> {
  await query(`update geo.poczta set status = case when $3::text is null then 'sent' else 'error' end, message_id = coalesce($2, message_id), error = $3 where id = $1`, [id, messageId, error?.slice(0, 400) ?? null]);
}

export type Box = "odebrane" | "wyslane" | "spam";
const BOX: Record<Box, string> = { odebrane: "direction = 'in' and status <> 'spam'", wyslane: "direction = 'out'", spam: "status = 'spam'" };

/** Lista maili; treść jest skrócona, całą daje getMail. */
export async function listMails(box: Box, portal: string, q = "", limit = 200): Promise<Mail[]> {
  return query<Mail>(
    `select ${COLS.replace("subject, body,", "subject, left(body, 400) as body,")} from geo.poczta
      where ${BOX[box]} and ($1 = '' or portal = $1)
        and ($2 = '' or strpos(lower(concat_ws(' ', from_addr, from_name, to_addr, subject, body)), lower($2)) > 0)
      order by created_at desc limit $3`,
    [portal, q, limit],
  );
}

/** Korespondencja, do której należy mail: całe zgłoszenie albo wymiana z tym samym adresem na tym samym portalu. Od najstarszych. */
export async function conversation(mail: Mail): Promise<Mail[]> {
  const rows = mail.source
    ? await query<Mail>(`select ${COLS} from geo.poczta where source = $1 and source_id = $2 order by created_at desc limit 30`, [mail.source, mail.sourceId])
    : await query<Mail>(
        `select ${COLS} from geo.poczta where source is null and portal is not distinct from $1 and lower(case direction when 'in' then from_addr else to_addr end) = lower($2)
           and (status <> 'spam' or id = $3) order by created_at desc limit 30`,
        [mail.portal, mail.direction === "in" ? mail.from : mail.to, mail.id],
      );
  return (rows.some((m) => m.id === mail.id) ? rows : [...rows, mail]).reverse();
}

/** Otwarcie rozmowy: jej nowe maile są przeczytane. */
export async function markRead(ids: string[]): Promise<void> {
  if (ids.length) await query(`update geo.poczta set status = 'read' where id = any($1::uuid[]) and direction = 'in' and status = 'new'`, [ids]);
}

export async function unreadByPortal(): Promise<Map<string, number>> {
  const rows = await query<{ portal: string; n: number }>(`select coalesce(portal, '') as portal, count(*)::int as n from geo.poczta where direction = 'in' and status = 'new' group by 1`);
  return new Map(rows.map((r) => [r.portal, r.n]));
}

export async function getMail(id: string): Promise<Mail | null> {
  return (await query<Mail>(`select ${COLS} from geo.poczta where id = $1`, [id]))[0] ?? null;
}

/** Maile przypięte do zgłoszeń, od najstarszych. Klucz mapy: rodzaj + id zgłoszenia. */
export async function mailsFor(items: { source: Source; id: string }[]): Promise<Map<string, Mail[]>> {
  const out = new Map<string, Mail[]>();
  if (!items.length) return out;
  const rows = await query<Mail>(
    `select ${COLS} from geo.poczta join unnest($1::text[], $2::uuid[]) as x(s, i) on source = x.s and source_id = x.i order by created_at`,
    [items.map((i) => i.source), items.map((i) => i.id)],
  );
  for (const r of rows) out.set(`${r.source}${r.sourceId}`, [...(out.get(`${r.source}${r.sourceId}`) ?? []), r]);
  return out;
}

export async function setMailStatus(id: string, status: "new" | "read" | "spam"): Promise<boolean> {
  return (await query(`update geo.poczta set status = $2 where id = $1 and direction = 'in' returning id`, [id, status])).length > 0;
}

/** Nieprzeczytane do czerwonego licznika. Brak migracji nie może wywrócić menu. */
export async function countUnreadMail(): Promise<number> {
  try {
    return (await query<{ n: number }>(`select count(*)::int as n from geo.poczta where direction = 'in' and status = 'new'`))[0]?.n ?? 0;
  } catch {
    return 0;
  }
}

/** Zgłoszenie, na które ktoś odpisuje: po Message-ID naszego maila. Tylko gdy pisze ta sama osoba, do której wysłaliśmy. */
export async function findThread(ids: string[], from: string): Promise<{ source: Source; sourceId: string; portal: string | null } | null> {
  if (!ids.length) return null;
  const rows = await query<{ source: Source; sourceId: string; portal: string | null }>(
    `select source, source_id as "sourceId", portal from geo.poczta where direction = 'out' and source is not null and message_id = any($1) and lower(to_addr) = lower($2) order by created_at desc limit 1`,
    [ids, from],
  );
  return rows[0] ?? null;
}

export type Unconfirmed = { source: Source; id: string; portal: string; email: string; firmName: string | null };

/** Zgłoszenia bez potwierdzenia, nowsze niż włączenie. Najwyżej `perDay` na dobę, żeby zalany formularz nie zepsuł opinii domeny. */
export async function listUnconfirmed(perDay = 150): Promise<Unconfirmed[]> {
  return query<Unconfirmed>(
    `select z.source, z.id, z.portal, z.email, z.firm_name as "firmName" from geo.v_zgloszenia z cross join geo.poczta_stan s
      where s.confirm_since is not null and z.created_at > s.confirm_since and z.created_at > now() - interval '1 day' and z.portal is not null
        and not exists (select 1 from geo.poczta p where p.kind = 'potwierdzenie' and p.source = z.source and p.source_id = z.id)
      order by z.created_at
      limit greatest(0, $1 - (select count(*) from geo.poczta where kind = 'potwierdzenie' and created_at > now() - interval '1 day'))`,
    [perDay],
  );
}

export async function getZgloszenieTarget(source: Source, id: string): Promise<{ email: string; portal: string | null; firmName: string | null } | null> {
  return (await query<{ email: string; portal: string | null; firmName: string | null }>(`select email, portal, firm_name as "firmName" from geo.v_zgloszenia where source = $1 and id = $2`, [source, id]))[0] ?? null;
}

/** Odpowiedź przygotowana w bazie i zatwierdzona przez Witka: wiersz ze statusem „error” i tym opisem. Nowy status wymagałby zmiany schematu. */
export const APPROVED = "zatwierdzone, czeka na wysłanie";

export type Approved = { id: string; portal: string; to: string; subject: string; body: string; inReplyTo: string | null };

/**
 * Bierze jedną zatwierdzoną odpowiedź i od razu oznacza ją jako wysyłaną, więc nie wyjdzie dwa razy, także przy dwóch kopiach aplikacji.
 * Pomija tę, której treść już poszła na ten sam adres z tego samego portalu.
 */
export async function claimApproved(): Promise<Approved | null> {
  const rows = await query<Approved>(
    `update geo.poczta p set status = 'sending', error = null
      where p.status = 'error' and p.id = (
        select q.id from geo.poczta q
         where q.direction = 'out' and q.kind = 'odpowiedz' and q.status = 'error' and q.error = $1 and q.portal is not null
           and not exists (select 1 from geo.poczta d where d.id <> q.id and d.direction = 'out' and d.status in ('sending', 'sent') and d.portal = q.portal
                            and lower(d.to_addr) = lower(q.to_addr) and d.subject = q.subject and d.body = q.body)
         order by q.created_at, q.id limit 1 for update skip locked)
      returning p.id, p.portal, p.to_addr as "to", p.subject, p.body,
        (select i.message_id from geo.poczta i where p.source is null and i.direction = 'in' and i.portal = p.portal and lower(i.from_addr) = lower(p.to_addr)
          order by i.created_at desc limit 1) as "inReplyTo"`,
    [APPROVED],
  );
  return rows[0] ?? null;
}

export async function purgeOldMail(): Promise<void> {
  await query(`delete from geo.poczta where created_at < now() - case when source = 'leads' then interval '12 months' else interval '24 months' end`);
}
