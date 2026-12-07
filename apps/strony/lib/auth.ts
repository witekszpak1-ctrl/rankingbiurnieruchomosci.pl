import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { domain, isProd, operators } from "./config";
import { db } from "./db";
import { serverSecret } from "./secret";
import type { SiteEntry } from "./sites";

/**
 * Logowanie bez hasła: kod z maila (6 cyfr, ważny 10 minut, 5 prób), potem podpisana sesja w ciasteczku na 30 dni.
 * Ten sam kod potwierdza e-mail przy zamawianiu darmowej strony. Operatorzy (my) to adresy z STRONY_OPERATORS.
 */

export const SESSION_COOKIE = "strony_sesja";
export const PENDING_COOKIE = "strony_logowanie";
const SESSION_TTL = 30 * 24 * 3600;
const PENDING_TTL = 15 * 60;
const CODE_TTL_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS = 3; // kodów na adres w ciągu 15 minut
const SEND_WINDOW_MS = 15 * 60_000;

export const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i;

export function normEmail(v: string): string | null {
  const e = v.trim().toLowerCase();
  return e.length <= 254 && EMAIL_RE.test(e) ? e : null;
}

// ---------- Sekret do podpisów ----------

const secret = serverSecret;

export async function loginAvailable(): Promise<boolean> {
  return (await secret()) !== null;
}

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const unb64 = (s: string) => Buffer.from(s, "base64url").toString("utf8");

function sign(key: string, body: string): string {
  return createHmac("sha256", key).update(body).digest("base64url");
}

async function makeToken(payload: Record<string, unknown>): Promise<string | null> {
  const key = await secret();
  if (!key) return null;
  const body = b64(JSON.stringify(payload));
  return `${body}.${sign(key, body)}`;
}

async function readToken<T extends { exp: number }>(token: string | undefined): Promise<T | null> {
  if (!token) return null;
  const key = await secret();
  if (!key) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const want = Buffer.from(sign(key, body));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(unb64(body)) as T;
    return typeof p.exp === "number" && p.exp * 1000 > Date.now() ? p : null;
  } catch {
    return null;
  }
}

// ---------- Ciasteczka ----------

/** Na subdomenach klientów ciasteczko obejmuje całą domenę serwisu, żeby jedno logowanie działało wszędzie. */
function cookieDomain(req: Request): string | null {
  const d = domain();
  if (!d) return null;
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  return host === d || host.endsWith(`.${d}`) ? d : null;
}

function cookieLine(req: Request, name: string, value: string, maxAge: number): string {
  const parts = [`${name}=${value}`, "Path=/", `Max-Age=${maxAge}`, "HttpOnly", "SameSite=Lax"];
  // Secure tylko przy https: na adresie tymczasowym bez https (http://...sslip.io) przeglądarka odrzuciłaby ciasteczko.
  const proto = (req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "")).split(",")[0].trim();
  if (isProd && proto === "https") parts.push("Secure");
  const d = cookieDomain(req);
  if (d) parts.push(`Domain=${d}`);
  return parts.join("; ");
}

export async function sessionCookie(req: Request, email: string): Promise<string | null> {
  const token = await makeToken({ e: email, exp: Math.floor(Date.now() / 1000) + SESSION_TTL });
  return token ? cookieLine(req, SESSION_COOKIE, token, SESSION_TTL) : null;
}

export function clearCookie(req: Request, name: string): string {
  return cookieLine(req, name, "", 0);
}

/** Adres, na który wysłaliśmy kod (krótko, podpisany), żeby nie trzymać go w adresie strony. */
export async function pendingCookie(req: Request, email: string): Promise<string | null> {
  const token = await makeToken({ e: email, exp: Math.floor(Date.now() / 1000) + PENDING_TTL });
  return token ? cookieLine(req, PENDING_COOKIE, token, PENDING_TTL) : null;
}

export async function sessionEmail(): Promise<string | null> {
  const jar = await cookies();
  const p = await readToken<{ e: string; exp: number }>(jar.get(SESSION_COOKIE)?.value);
  return p && typeof p.e === "string" ? p.e : null;
}

export async function pendingEmail(): Promise<string | null> {
  const jar = await cookies();
  const p = await readToken<{ e: string; exp: number }>(jar.get(PENDING_COOKIE)?.value);
  return p && typeof p.e === "string" ? p.e : null;
}

// ---------- Uprawnienia ----------

/** Operator: adres z STRONY_OPERATORS albo administrator zalogowany hasłem. Lokalnie, gdy lista jest pusta, każdy zalogowany jest operatorem (do testów). */
export function isOperator(email: string | null): boolean {
  if (!email) return false;
  if (email.startsWith("admin ")) return true; // sesja z logowania loginem i hasłem (lib/admin-haslo.ts)
  const list = operators();
  if (!list.length) return !isProd;
  return list.includes(email);
}

/** Kto może otworzyć panel strony: demo każdy, stronę klienta jej właściciel albo operator. */
export function canManage(email: string | null, entry: SiteEntry): boolean {
  if (entry.demo) return true;
  if (!email) return false;
  return isOperator(email) || entry.stored?.ownerEmail === email;
}

// ---------- Kody z maila ----------

export type CodePurpose = { analysisId?: string };

type CodeRecord = { email: string; hash: string; expiresAt: number; attempts: number; sends: number[]; purpose: CodePurpose };

const codeId = (email: string) => createHash("sha256").update(email).digest("hex").slice(0, 40);

async function codeHash(email: string, code: string): Promise<string> {
  const key = (await secret()) ?? "brak";
  return createHmac("sha256", key).update(`${email}:${code}`).digest("hex");
}

/** Nowy kod dla adresu. Zwraca null, gdy w ostatnich 15 minutach wysłaliśmy już 3 kody. */
export async function issueCode(email: string, purpose: CodePurpose): Promise<string | null> {
  const id = codeId(email);
  const now = Date.now();
  const prev = (await db.get<CodeRecord>("code", id))?.data;
  const sends = (prev?.sends ?? []).filter((t) => now - t < SEND_WINDOW_MS);
  if (sends.length >= MAX_SENDS) return null;
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const rec: CodeRecord = { email, hash: await codeHash(email, code), expiresAt: now + CODE_TTL_MS, attempts: 0, sends: [...sends, now], purpose };
  await db.put("code", id, null, rec, now);
  return code;
}

export type VerifyResult = { ok: true; purpose: CodePurpose } | { ok: false; reason: "brak" | "wygasl" | "zly" | "limit" };

export async function verifyCode(email: string, code: string): Promise<VerifyResult> {
  const id = codeId(email);
  const row = await db.get<CodeRecord>("code", id);
  if (!row) return { ok: false, reason: "brak" };
  const rec = row.data;
  if (!rec.hash) return { ok: false, reason: "brak" };
  if (rec.expiresAt < Date.now()) return { ok: false, reason: "wygasl" };
  if (rec.attempts >= MAX_ATTEMPTS) return { ok: false, reason: "limit" };
  const want = Buffer.from(rec.hash, "hex");
  const got = Buffer.from(await codeHash(email, code.replace(/\D/g, "").slice(0, 6)), "hex");
  if (want.length === got.length && timingSafeEqual(want, got)) {
    // Kod jednorazowy: po użyciu tylko unieważniamy, licznik wysyłek zostaje (limit 3 na 15 minut).
    await db.put("code", id, null, { ...rec, hash: "", expiresAt: 0 }, row.createdAt);
    return { ok: true, purpose: rec.purpose };
  }
  await db.put("code", id, null, { ...rec, attempts: rec.attempts + 1 }, row.createdAt);
  return { ok: false, reason: rec.attempts + 1 >= MAX_ATTEMPTS ? "limit" : "zly" };
}
