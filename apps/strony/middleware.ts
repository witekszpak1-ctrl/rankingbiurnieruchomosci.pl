import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE, LANG_HEADER, ROUTES, internalPath, isLang, oldRoute, pickLang } from "@/lib/trasy";

/**
 * Każda strona klienta ma subdomenę: <slug>.<STRONY_DOMENA> (lokalnie <slug>.localhost:3200).
 * Middleware przepisuje taki adres na /s/<slug>/..., a nagłówek x-strony-base mówi stronie, że linki mają być bez prefiksu.
 * Trasy /api, pliki Next, strona logowania i regulamin (wspólne dla całej domeny) idą bez zmian.
 *
 * Na głównej domenie (bez subdomeny klienta) dochodzą języki stron sprzedażowych (lib/trasy.ts):
 * - /pl, /en, /de: nagłówek x-fl-lang dla <html lang>, a angielskie i niemieckie nazwy adresów przepisujemy na polskie foldery,
 * - stare adresy bez przedrostka z listy REDIRECT_OLD przekierowują do wersji z przedrostkiem (ciasteczko, potem język przeglądarki).
 * Adres z przedrostkiem nigdy nie przekierowuje na inny język.
 */
export function middleware(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.delete("x-strony-base"); // nagłówek ustawia tylko middleware, nigdy przeglądarka
  headers.delete(LANG_HEADER);

  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const domain = (process.env.STRONY_DOMENA ?? "").toLowerCase();
  let sub: string | null = null;
  if (host.endsWith(".localhost")) sub = host.slice(0, -".localhost".length);
  else if (domain && host.endsWith(`.${domain}`)) sub = host.slice(0, -(domain.length + 1));

  const { pathname } = req.nextUrl;
  const passThrough = pathname.startsWith("/api/") || pathname.startsWith("/_next/") || pathname.startsWith("/s/") || pathname === "/logowanie" || pathname === "/regulamin";
  if (!sub || sub === "www" || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(sub) || passThrough) {
    if ((!sub || sub === "www") && !passThrough) {
      const res = languageRoute(req, headers);
      if (res) return res;
    }
    return NextResponse.next({ request: { headers } });
  }

  const url = req.nextUrl.clone();
  url.pathname = `/s/${sub}${pathname === "/" ? "" : pathname}`;
  headers.set("x-strony-base", "");
  const res = NextResponse.rewrite(url, { request: { headers } });
  res.headers.set("X-Robots-Tag", "noindex, nofollow"); // podglądy nie trafiają do Google
  return res;
}

/** Języki stron sprzedażowych na głównej domenie. Zwraca null, gdy adres nie jest stroną sprzedażową. */
function languageRoute(req: NextRequest, headers: Headers): NextResponse | null {
  const { pathname } = req.nextUrl;
  const m = pathname.match(/^\/([a-z]{2})(?:\/(.*))?$/);
  if (m && isLang(m[1])) {
    const lang = m[1];
    const rest = (m[2] ?? "").replace(/\/+$/, "");
    headers.set(LANG_HEADER, lang);
    if (rest && lang !== "pl") {
      const internal = internalPath(lang, rest);
      if (internal && internal !== rest) {
        const url = req.nextUrl.clone();
        url.pathname = `/${lang}/${internal}`;
        return NextResponse.rewrite(url, { request: { headers } });
      }
    }
    return NextResponse.next({ request: { headers } });
  }

  let key = oldRoute(pathname);
  // Powrót ze starego formularza darmowej analizy (/?zgloszenie=...&f=...) należy do dawnej strony głównej, dziś /pl/strony.
  if (key === "home" && (req.nextUrl.searchParams.has("zgloszenie") || req.nextUrl.searchParams.has("f"))) key = "strony";
  if (key) {
    const lang = pickLang(req.cookies.get(LANG_COOKIE)?.value, req.headers.get("accept-language"));
    const slug = ROUTES[key][lang] ?? ROUTES[key].pl ?? "";
    const target = ROUTES[key][lang] === null ? "pl" : lang;
    const url = req.nextUrl.clone(); // zachowuje parametry (np. ?zgloszenie=... ze starych linków w mailach)
    url.pathname = `/${target}${slug ? `/${slug}` : ""}`;
    // 307, nie 308: cel zależy od języka, więc przeglądarka nie może zapamiętać go na stałe.
    const res = NextResponse.redirect(url, 307);
    res.headers.set("Vary", "Accept-Language, Cookie");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }
  return null;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
