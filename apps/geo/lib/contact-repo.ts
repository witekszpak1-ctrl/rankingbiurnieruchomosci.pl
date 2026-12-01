import { query } from "./db";

/** Wiadomości z formularza kontaktowego (geo.contact_messages, migracja 0018) dla panelu administratora. */

export type ContactRow = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  topic: string;
  message: string;
  createdAt: Date;
  handledAt: Date | null;
};

export type ContactList = { rows: ContactRow[]; open: number; total: number };

function missingTable(e: unknown): boolean {
  return Boolean(e && typeof e === "object" && "code" in e && (e as { code?: string }).code === "42P01");
}

/** Najnowsze wiadomości. null, gdy tabeli jeszcze nie ma (migracja 0018 nie została uruchomiona). */
export async function listContactMessages(limit = 300): Promise<ContactList | null> {
  try {
    const [rows, counts] = await Promise.all([
      query<ContactRow>(
        `select id, name, email, company, topic, message, created_at as "createdAt", handled_at as "handledAt"
           from geo.contact_messages order by (handled_at is not null), created_at desc limit $1`,
        [limit],
      ),
      query<{ open: number; total: number }>(
        `select count(*) filter (where handled_at is null)::int as open, count(*)::int as total from geo.contact_messages`,
      ),
    ]);
    return { rows, open: counts[0]?.open ?? 0, total: counts[0]?.total ?? 0 };
  } catch (e) {
    if (missingTable(e)) return null;
    throw e;
  }
}

export async function setContactHandled(id: string, handled: boolean): Promise<boolean> {
  const rows = await query(
    `update geo.contact_messages set handled_at = case when $2 then coalesce(handled_at, now()) else null end where id = $1 returning id`,
    [id, handled],
  );
  return rows.length > 0;
}
