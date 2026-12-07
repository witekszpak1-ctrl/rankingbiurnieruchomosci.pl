import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "./db";

/**
 * Logowanie administratora loginem i hasłem (obok logowania kodem z maila).
 * Hasło trzymamy tylko jako skrót scrypt w rekordzie "setting/admin-haslo". Pierwsze ustawienie wymaga jednorazowego
 * linku z tokenem STRONY_SETUP_TOKEN (zmienna serwera), potem zmienić hasło może tylko zalogowany operator.
 * Sesja administratora ma w ciasteczku "admin <login>" (spacja nie występuje w adresach e-mail, więc nie da się jej podrobić kodem).
 */

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const ID = "admin-haslo";
export const ADMIN_PREFIX = "admin ";

type AdminRecord = { login: string; salt: string; hash: string; updatedAt: number };

export const LOGIN_RE = /^[a-z0-9._@-]{3,64}$/;
export const MIN_PASSWORD = 10;

export function normLogin(v: string): string | null {
  const l = v.trim().toLowerCase();
  return LOGIN_RE.test(l) ? l : null;
}

export async function adminLogin(): Promise<string | null> {
  return (await db.get<AdminRecord>("setting", ID))?.data.login ?? null;
}

export async function setAdminPassword(login: string, password: string): Promise<void> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  await db.put<AdminRecord>("setting", ID, null, { login, salt: salt.toString("hex"), hash: hash.toString("hex"), updatedAt: Date.now() });
}

export async function checkAdminPassword(login: string, password: string): Promise<boolean> {
  const rec = (await db.get<AdminRecord>("setting", ID))?.data;
  // Liczymy skrót także przy złym loginie, żeby czas odpowiedzi nie zdradzał, czy login istnieje.
  const salt = rec ? Buffer.from(rec.salt, "hex") : randomBytes(16);
  const got = await scrypt(password, salt, 64);
  if (!rec || rec.login !== login) return false;
  const want = Buffer.from(rec.hash, "hex");
  return want.length === got.length && timingSafeEqual(want, got);
}

/** Jednorazowy link do pierwszego ustawienia hasła: działa tylko, gdy hasła jeszcze nie ma i token zgadza się z serwerem. */
export function setupTokenOk(token: string | null): boolean {
  const want = (process.env.STRONY_SETUP_TOKEN ?? "").trim();
  if (want.length < 24 || !token) return false;
  const a = Buffer.from(want);
  const b = Buffer.from(token.trim());
  return a.length === b.length && timingSafeEqual(a, b);
}
