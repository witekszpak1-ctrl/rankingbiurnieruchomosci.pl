import { createHash, randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { isProd } from "./config";
import { dataDir } from "./db";

/**
 * Sekret serwera: podpisy sesji i kodów oraz szyfrowanie kluczy wpisanych w panelu operatora.
 * STRONY_SESSION_SECRET (min. 32 znaki). Lokalnie bez niego losujemy sekret i trzymamy go w .data.
 * Na produkcji bez sekretu logowanie jest wyłączone, a klucze z panelu nie działają.
 */

const g = globalThis as unknown as { __stronySecret?: string | null };

export async function serverSecret(): Promise<string | null> {
  if (g.__stronySecret !== undefined) return g.__stronySecret;
  const fromEnv = (process.env.STRONY_SESSION_SECRET ?? "").trim();
  if (fromEnv.length >= 32) return (g.__stronySecret = fromEnv);
  if (isProd) {
    console.error("[logowanie] brak STRONY_SESSION_SECRET (min. 32 znaki), logowanie wyłączone");
    return (g.__stronySecret = null);
  }
  const file = path.join(dataDir(), "sekret-dev.txt");
  try {
    const s = (await fs.readFile(file, "utf8")).trim();
    if (s.length >= 32) return (g.__stronySecret = s);
  } catch {}
  const s = randomBytes(32).toString("hex");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, s, { mode: 0o600 });
  return (g.__stronySecret = s);
}

/** Osobny klucz 32 bajty do danego celu (np. szyfrowanie kluczy API), wyprowadzony z sekretu serwera. */
export async function serverKey(purpose: string): Promise<Buffer | null> {
  const s = await serverSecret();
  return s ? createHash("sha256").update(`strony:${purpose}:${s}`).digest() : null;
}
