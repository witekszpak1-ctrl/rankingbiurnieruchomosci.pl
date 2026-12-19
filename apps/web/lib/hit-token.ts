/** Token, którym middleware podpisuje zgłoszenia wejść do /api/analityka/hit (Web Crypto: działa w edge i w Node). */
export async function hitToken(secret: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`rbn-hit:${secret}`));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

type Env = Record<string, string | undefined>;

/**
 * Sekret do podpisu zgłoszeń wejść. Portale inne niż nieruchomości nie mają panelu, więc nie mają ADMIN_SESSION_SECRET
 * i do 19.12.2026 nie zapisywały żadnych wejść (zera w AI Stats). Wtedy podpisujemy adresem bazy: każdy portal go ma,
 * zna go tylko serwer, a do zgłoszenia trafia wyłącznie skrót. Zgłoszenie wysyła i sprawdza ta sama aplikacja.
 */
export function hitSecret(env: Env = process.env): string | null {
  return env.ADMIN_SESSION_SECRET?.trim() || env.DATABASE_URL?.trim() || null;
}
