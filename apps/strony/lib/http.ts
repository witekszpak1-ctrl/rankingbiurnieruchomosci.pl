/** Wspólne drobiazgi dla tras API: ochrona przed wysłaniem formularza z obcej strony i bezpieczne przekierowania. */

export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // stare przeglądarki i curl; limity i walidacja i tak obowiązują
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Ścieżka powrotu z formularza: tylko w obrębie tej samej domeny, bez zapytania i kotwicy. */
export function safeBack(v: FormDataEntryValue | null, fallback = "/"): string {
  if (typeof v !== "string") return fallback;
  const p = v.split(/[?#]/)[0];
  if (!p.startsWith("/") || p.startsWith("//") || p.includes("\\") || p.length > 200) return fallback;
  return p;
}

/** Przekierowanie po POST z adresem względnym, żeby działało tak samo za proxy Coolify, na subdomenie i lokalnie. */
export function seeOther(path: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: path, "Cache-Control": "no-store" });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(null, { status: 303, headers });
}

export function withQuery(path: string, query: Record<string, string>, hash?: string): string {
  const q = new URLSearchParams(query).toString();
  return `${path}${q ? `?${q}` : ""}${hash ? `#${hash}` : ""}`;
}
