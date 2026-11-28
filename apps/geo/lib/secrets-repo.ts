import { query } from "./db";
import { decryptSecret, encryptSecret, providerByName, secretsKeyProblem } from "./secrets";

/**
 * Zapis i odczyt kluczy API w geo.secrets (db/geo/0006_settings_bots.sql). Do przeglądarki nigdy nie trafia wartość:
 * lista zwraca tylko nazwę, ostatnie 4 znaki i datę. Wartości nie logujemy. Jedyne miejsce, które odszyfrowuje, to getSecret.
 */

export type SecretMeta = { name: string; last4: string; updatedAt: Date; updatedBy: string | null };

export async function listSecretMeta(): Promise<SecretMeta[]> {
  const rows = await query<{ name: string; last4: string; updated_at: Date; updated_by: string | null }>(
    `select name, last4, updated_at, updated_by from geo.secrets order by name`,
  );
  return rows.map((r) => ({ name: r.name, last4: r.last4, updatedAt: r.updated_at, updatedBy: r.updated_by }));
}

export async function saveSecret(name: string, value: string, by: string): Promise<void> {
  if (!providerByName(name)) throw new Error("Nieznany dostawca.");
  const enc = encryptSecret(name, value);
  await query(
    `insert into geo.secrets (name, ciphertext, iv, tag, last4, updated_at, updated_by) values ($1, $2, $3, $4, $5, now(), $6)
     on conflict (name) do update set ciphertext = excluded.ciphertext, iv = excluded.iv, tag = excluded.tag,
       last4 = excluded.last4, updated_at = now(), updated_by = excluded.updated_by`,
    [name, enc.ciphertext, enc.iv, enc.tag, enc.last4, by.slice(0, 200)],
  );
}

export async function deleteSecret(name: string): Promise<boolean> {
  const rows = await query<{ name: string }>(`delete from geo.secrets where name = $1 returning name`, [name]);
  return rows.length > 0;
}

/**
 * Odszyfrowany klucz API dla kodu serwerowego (na razie nic z niego nie korzysta). Zwraca null, gdy klucza nie zapisano.
 * Rzuca błąd, gdy GEO_SECRETS_KEY jest błędna albo się zmieniła (znacznik GCM nie przejdzie). Nie wołać z kodu, który trafia do przeglądarki.
 */
export async function getSecret(name: string): Promise<string | null> {
  const problem = secretsKeyProblem();
  if (problem) throw new Error(problem);
  const rows = await query<{ ciphertext: Buffer; iv: Buffer; tag: Buffer }>(`select ciphertext, iv, tag from geo.secrets where name = $1`, [name]);
  const row = rows[0];
  if (!row) return null;
  return decryptSecret(name, row);
}
