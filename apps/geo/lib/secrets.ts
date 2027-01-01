/**
 * Szyfrowanie kluczy API (AES-256-GCM). Czyste funkcje bez bazy, żeby dało się je testować.
 * Klucz szyfrujący wyprowadzamy (HKDF-SHA-256) ze zmiennej GEO_SECRETS_KEY (co najmniej 32 znaki; zapas: GEO_SESSION_SECRET). Nazwa sekretu jest
 * danymi uwierzytelnianymi (AAD), więc szyfrogramu nie da się podłożyć pod inną nazwę. Wartości nigdy nie logujemy
 * i nie zwracamy do przeglądarki: na ekran trafia tylko maska (np. "sk-…a1b2").
 */
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

export const SECRETS_KEY_MIN = 32;

export type Provider = { name: string; label: string; prefix: string; hint: string; check: RegExp };

/** Dostawcy kluczy API. Nowego dodajemy tutaj; strona ustawień i getSecret działają dla każdej nazwy z tej listy. */
export const PROVIDERS: Provider[] = [
  { name: "openai", label: "OpenAI", prefix: "sk-", hint: "Klucz zaczyna się od sk- (platform.openai.com > API keys).", check: /^sk-[A-Za-z0-9_-]{20,250}$/ },
  { name: "anthropic", label: "Anthropic (Claude)", prefix: "sk-ant-", hint: "Klucz zaczyna się od sk-ant- (console.anthropic.com > API keys). Analiza na żywo pyta przez niego Claude.", check: /^sk-ant-[A-Za-z0-9_-]{20,250}$/ },
  // Analiza na żywo (darmowy audyt dowolnej strony): LiteScrape czyta stronę firmy i pyta Gemini, Google AI Mode,
  // Google AI Overview i Bing AI; DataForSEO pyta ChatGPT. Te same konta co w robocie pomiarów.
  { name: "litescrape", label: "LiteScrape", prefix: "", hint: "Ten sam klucz co w panelu kosztów robota (litescrape.com > API keys). Bez niego analiza na żywo nie ruszy.", check: /^[A-Za-z0-9_.:-]{16,256}$/ },
  { name: "dataforseo", label: "DataForSEO (ChatGPT)", prefix: "", hint: "Login i hasło API w jednym polu: login:hasło (panel DataForSEO > API Access). Bez niego analiza pominie ChatGPT.", check: /^[^\s:]{3,254}:[^\s]{6,200}$/ },
  // Jedna skrzynka, do której trafiają adresy wszystkich portali (/admin/poczta).
  { name: "poczta", label: "Poczta portali", prefix: "", hint: "Adres skrzynki i jej hasło w jednym polu: adres:hasło. Z niej wychodzą maile wszystkich portali i do niej przychodzą odpowiedzi.", check: /^[^\s:@]{1,64}@[^\s:@]{3,200}:[^\s]{6,200}$/ },
];

export function providerByName(name: string): Provider | null {
  return PROVIDERS.find((p) => p.name === name) ?? null;
}

export type Encrypted = { ciphertext: Buffer; iv: Buffer; tag: Buffer; last4: string };

/**
 * GEO_SECRETS_KEY, a gdy jej nie ma, GEO_SESSION_SECRET (bez niego nie działa logowanie, więc na serwerze zawsze jest). HKDF ma własną
 * sól, więc klucz szyfrujący jest inny niż klucz sesji. Po dodaniu albo zmianie zmiennej zapisane klucze trzeba wpisać od nowa.
 */
function secretsKeySource(): string | undefined {
  return process.env.GEO_SECRETS_KEY || process.env.GEO_SESSION_SECRET;
}

/** Sprawdza zmienną GEO_SECRETS_KEY. Zwraca powód, dla którego zapis kluczy jest niemożliwy, albo null. */
export function secretsKeyProblem(raw: string | undefined = secretsKeySource()): string | null {
  if (!raw) return "Brak zmiennej środowiska GEO_SECRETS_KEY.";
  if (raw.length < SECRETS_KEY_MIN) return `GEO_SECRETS_KEY jest za krótka (najmniej ${SECRETS_KEY_MIN} znaków).`;
  return null;
}

export function deriveKey(raw: string | undefined = secretsKeySource()): Buffer {
  const problem = secretsKeyProblem(raw);
  if (problem) throw new Error(problem);
  return Buffer.from(hkdfSync("sha256", Buffer.from(raw as string, "utf8"), Buffer.from("geotrace-secrets-v1"), Buffer.from("aes-256-gcm"), 32));
}

export function encryptSecret(name: string, plaintext: string, key: Buffer = deriveKey()): Encrypted {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(name, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return { ciphertext, iv, tag: cipher.getAuthTag(), last4: plaintext.slice(-4) };
}

/** Rzuca błędem, gdy klucz, nazwa albo dane są niezgodne (znacznik GCM nie przejdzie). */
export function decryptSecret(name: string, enc: Pick<Encrypted, "ciphertext" | "iv" | "tag">, key: Buffer = deriveKey()): string {
  const decipher = createDecipheriv("aes-256-gcm", key, enc.iv);
  decipher.setAAD(Buffer.from(name, "utf8"));
  decipher.setAuthTag(enc.tag);
  return Buffer.concat([decipher.update(enc.ciphertext), decipher.final()]).toString("utf8");
}

/** Maska do wyświetlenia: początek typowy dla dostawcy i ostatnie 4 znaki. */
export function maskSecret(prefix: string, last4: string): string {
  return `${prefix}…${last4}`;
}

/** Wartość z formularza: usuwa białe i niewidoczne znaki, sprawdza format dostawcy. */
export function parseSecretValue(provider: Provider, raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const value = raw.replace(/[\s​-‍﻿]/g, "");
  if (!value) return { ok: false, error: "Wklej klucz API." };
  if (!provider.check.test(value)) return { ok: false, error: `To nie wygląda na klucz ${provider.label}. ${provider.hint}` };
  return { ok: true, value };
}
