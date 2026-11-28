import { query } from "./db";
import { hashPassword, verifyPassword } from "./password";
import type { CompanyValues } from "./settings";

/** Zapis ustawień konta. Każda zmiana firmy jest ograniczona do kont, których właścicielem jest zalogowany użytkownik. */

export type EditableAccount = { id: string; name: string; domain: string | null; nip: string | null };

export async function loadEditableAccounts(userId: string): Promise<EditableAccount[]> {
  return query<EditableAccount>(
    `select id, name, primary_domain as domain, nip from geo.accounts where owner_user_id = $1 order by created_at`,
    [userId],
  );
}

/** Aktualizuje firmę tylko gdy konto należy do użytkownika. Zwraca false, gdy konta nie ma albo jest cudze. */
export async function updateOwnedAccount(userId: string, accountId: string, v: CompanyValues): Promise<boolean> {
  const rows = await query<{ id: string }>(
    `update geo.accounts set name = $3, primary_domain = $4, nip = $5
      where id = $1 and owner_user_id = $2 returning id`,
    [accountId, userId, v.name, v.domain, v.nip],
  );
  return rows.length === 1;
}

export async function updateUserName(userId: string, name: string | null): Promise<void> {
  await query(`update geo.users set name = $2 where id = $1`, [userId, name]);
}

/** Zmienia hasło po sprawdzeniu obecnego. Zwraca false, gdy obecne hasło się nie zgadza. */
export async function changeUserPassword(userId: string, current: string, next: string): Promise<boolean> {
  const rows = await query<{ hash: string }>(`select password_hash as hash from geo.users where id = $1 and disabled_at is null`, [userId]);
  if (!verifyPassword(current, rows[0]?.hash)) return false;
  await query(`update geo.users set password_hash = $2 where id = $1`, [userId, hashPassword(next)]);
  return true;
}
