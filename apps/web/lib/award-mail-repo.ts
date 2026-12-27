import { buildAwardQueue, cityProof, normEmail, type AwardCard, type CityProof, type ContactEmail, type Recipient, type Skipped } from "./award-mail";
import { pickCityLeaders } from "./awards";
import { listPublishedCards } from "./catalog";
import { query } from "./db";
import { verticalIdSql } from "./vertical-scope";

/**
 * Dane do maili laureatów Wyróżnień (lib/award-mail.ts). Tylko odczyt: laureaci z tego samego wyliczenia co strona
 * /wyroznienia-2026, adresy z contacts, lista "nie pisać" i prośby o usunięcie. Tabele award_mails i mail_suppressions
 * są w migracji db/migrations/0025_award_mails.sql; dopóki jej nie ma, panel pokazuje podgląd bez historii.
 */

export type SentRow = { brandId: string; emailNorm: string; status: string; place: number; cityName: string; email: string; sentAt: Date | null };

export type AwardMailData = {
  /** Czy migracja 0025 jest zastosowana (tabele award_mails i mail_suppressions istnieją). */
  tablesReady: boolean;
  laureates: number;
  queue: Recipient[];
  skipped: Skipped[];
  sent: SentRow[];
  sentToday: number;
};

async function tablesExist(): Promise<boolean> {
  const rows = await query<{ ok: boolean }>(
    `select to_regclass('public.award_mails') is not null and to_regclass('public.mail_suppressions') is not null as ok`,
  );
  return Boolean(rows[0]?.ok);
}

export async function loadAwardMailData(): Promise<AwardMailData> {
  const cards = (await listPublishedCards()) as AwardCard[];
  const leaders = pickCityLeaders(cards);
  const brandIds = [...new Set(leaders.flatMap((c) => c.leaders.map((l) => l.brandId)))];

  const [contacts, removalBrands, removalEmails, ready] = await Promise.all([
    query<ContactEmail>(
      `select brand_id as "brandId", value as email, email_kind as "emailKind", mx_ok as "mxOk"
         from contacts where kind = 'email' and brand_id = any($1::uuid[]) order by created_at`,
      [brandIds],
    ),
    // Prośby o usunięcie: zgłoszenie właściciela z profilu albo formularz /dla-firm z NIP-em firmy.
    query<{ id: string }>(
      `select brand_id as id from owner_claims where wants = 'remove' and status <> 'rejected' and brand_id is not null
       union
       select b.id from requests r join legal_entities le on le.nip = r.nip join brands b on b.legal_entity_id = le.id
        where r.kind = 'removal' and r.status <> 'rejected'`,
    ),
    query<{ email: string }>(`select requester_email as email from requests where kind = 'removal' and status <> 'rejected'`),
    tablesExist(),
  ]);

  const suppressed = new Set(removalEmails.map((r) => normEmail(r.email)));
  let sent: SentRow[] = [];
  let sentToday = 0;
  if (ready) {
    const [supp, rows, today] = await Promise.all([
      query<{ email_norm: string }>(`select email_norm from mail_suppressions`),
      query<SentRow>(
        `select brand_id as "brandId", email_norm as "emailNorm", status, place, city_name as "cityName", email, sent_at as "sentAt"
           from award_mails where vertical_id = ${verticalIdSql()} and status <> 'failed'
          order by coalesce(sent_at, created_at) desc`,
      ),
      query<{ n: number }>(
        `select count(*)::int as n from award_mails
          where vertical_id = ${verticalIdSql()} and status = 'sent'
            and sent_at >= (date_trunc('day', now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw')`,
      ),
    ]);
    for (const r of supp) suppressed.add(r.email_norm);
    sent = rows;
    sentToday = today[0]?.n ?? 0;
  }

  const { queue, skipped } = buildAwardQueue({
    leaders,
    contacts,
    suppressed,
    removalBrands: new Set(removalBrands.map((r) => r.id)),
    sentBrands: new Set(sent.map((s) => s.brandId)),
    sentEmails: new Set(sent.map((s) => s.emailNorm)),
  });
  return { tablesReady: ready, laureates: brandIds.length, queue, skipped, sent, sentToday };
}

/** Wypisanie adresu z linku w mailu. Zwraca false, gdy tabeli jeszcze nie ma (migracja 0025). */
export async function suppressEmail(email: string, reason: "unsubscribe" | "manual", note: string | null = null): Promise<boolean> {
  if (!(await tablesExist())) return false;
  await query(
    `insert into mail_suppressions (email_norm, reason, note) values ($1, $2, $3) on conflict (email_norm) do nothing`,
    [normEmail(email), reason, note],
  );
  return true;
}

/**
 * Wpisy z 1. miejsca, do których wolno napisać, z dowodem, że biuro naprawdę jest w tym mieście. Na listach części
 * miejscowości są biura z całej Polski (nazwa miejscowości to zwykłe słowo, np. "Red", "Gaj"), a takiej firmie nie
 * piszemy, że wygrała ranking miasta, w którym jej nie ma.
 */
export async function firstPlaces(): Promise<{ wpis: string; dowod: CityProof | null }[]> {
  const { queue } = await loadAwardMailData();
  const may = new Set(queue.filter((r) => r.place === 1).map((r) => r.brandId));
  const first = pickCityLeaders((await listPublishedCards()) as AwardCard[]).flatMap((c) =>
    c.leaders.filter((l) => l.position === 1 && l.slug && may.has(l.brandId)).map((l) => ({ wpis: `${c.citySlug}/${l.slug}`, city: c.cityName, id: l.listingId })),
  );
  const rows = await query<{ id: string; source: string | null; registry: string | null; addresses: string[] }>(
    `select l.id, l.city_source as source, le.registered_address ->> 'city' as registry,
            coalesce((select array_agg((f.value #>> '{}') || ' ' || coalesce(f.quote, '')) from facts f
                       where f.brand_id = l.brand_id and f.is_current and f.type in ('address', 'address_hint')), '{}') as addresses
       from listings l join brands b on b.id = l.brand_id left join legal_entities le on le.id = b.legal_entity_id
      where l.id = any($1::uuid[])`,
    [first.map((f) => f.id)],
  );
  const byId = new Map(rows.map((r) => [r.id, r]));
  return first.map(({ wpis, city, id }) => {
    const r = byId.get(id);
    return { wpis, dowod: r ? cityProof(city, r) : null };
  });
}
