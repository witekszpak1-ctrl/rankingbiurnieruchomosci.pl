/**
 * Adres, pod którym strona woła samą siebie z middleware (statystyki wejść, przekierowania i kody 410).
 *
 * Na własnym serwerze (next start za serwerem proxy) request.nextUrl.origin dostaje schemat z nagłówka
 * x-forwarded-proto, czyli https, a aplikacja słucha tylko po http: wywołanie nie dochodzi i po cichu przepada
 * (30.11.2026: brak statystyk wejść, 404 zamiast przekierowań). Na Vercelu adres żądania działa, zostaje bez zmian.
 */
export function internalOrigin(requestOrigin: string, env: Record<string, string | undefined> = process.env): string {
  if (env.VERCEL || !requestOrigin.startsWith("https:")) return requestOrigin;
  return `http://127.0.0.1:${env.PORT || 3000}`;
}
