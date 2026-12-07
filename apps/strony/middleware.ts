import { NextResponse, type NextRequest } from "next/server";

/**
 * Każda strona klienta ma subdomenę: <slug>.<STRONY_DOMENA> (lokalnie <slug>.localhost:3200).
 * Middleware przepisuje taki adres na /s/<slug>/..., a nagłówek x-strony-base mówi stronie, że linki mają być bez prefiksu.
 * Trasy /api, pliki Next, strona logowania i regulamin (wspólne dla całej domeny) idą bez zmian.
 */
export function middleware(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.delete("x-strony-base"); // nagłówek ustawia tylko middleware, nigdy przeglądarka

  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const domain = (process.env.STRONY_DOMENA ?? "").toLowerCase();
  let sub: string | null = null;
  if (host.endsWith(".localhost")) sub = host.slice(0, -".localhost".length);
  else if (domain && host.endsWith(`.${domain}`)) sub = host.slice(0, -(domain.length + 1));

  const { pathname } = req.nextUrl;
  const passThrough = pathname.startsWith("/api/") || pathname.startsWith("/_next/") || pathname.startsWith("/s/") || pathname === "/logowanie" || pathname === "/regulamin";
  if (!sub || sub === "www" || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(sub) || passThrough) {
    return NextResponse.next({ request: { headers } });
  }

  const url = req.nextUrl.clone();
  url.pathname = `/s/${sub}${pathname === "/" ? "" : pathname}`;
  headers.set("x-strony-base", "");
  const res = NextResponse.rewrite(url, { request: { headers } });
  res.headers.set("X-Robots-Tag", "noindex, nofollow"); // podglądy nie trafiają do Google
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
