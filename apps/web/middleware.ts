import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

import { reportHit } from "./lib/analytics-edge";
import { internalOrigin } from "./lib/internal-origin";
import { GONE_HTML, isCandidatePath, pathStatus } from "./lib/path-status";
import { externalAdminUrl, isPathDisabled } from "./lib/portal";
import { reportBot } from "./lib/pulse-bots";
import { SESSION_COOKIE, verifySession } from "./lib/session";

// Chroni cały /admin poza stroną logowania. Akcje serwerowe dodatkowo wołają requireAdmin().
// Poza panelem: zgłasza boty (wyszukiwarki, AI, podglądy linków) do „Statystyk stron” w CRM
// i zapisuje każde wejście w statystykach serwisu (lib/analytics-edge.ts, bez cookies i bez adresu IP).
export async function middleware(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;
  if (pathname !== "/admin" && !pathname.startsWith("/admin/")) {
    // Podgląd szkicu Premium (/podglad/<token>): nie zgłaszamy go jako wejścia ani bota i nie szukamy dla niego przekierowań.
    if (pathname.startsWith("/podglad/")) return NextResponse.next();
    reportBot(request, event);
    // Funkcje wyłączone w tym portalu (np. oferty i blog w portalu bez nich): zwykła strona 404 z tej samej aplikacji.
    if (isPathDisabled(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = "/nie-ma-takiej-strony";
      url.search = "";
      return NextResponse.rewrite(url, { status: 404 });
    }
    // Przeniesione i scalone profile: przekierowanie stałe; wycofane wpisy i puste miasta: 410 (plan poprawy, etap 2-3).
    if (isCandidatePath(pathname)) {
      const status = await pathStatus(pathname, internalOrigin(request.nextUrl.origin), (p) => event.waitUntil(p));
      if (status?.kind === "redirect") {
        const url = request.nextUrl.clone();
        url.pathname = status.to;
        return NextResponse.redirect(url, 301);
      }
      if (status?.kind === "gone") {
        return new NextResponse(GONE_HTML, { status: 410, headers: { "content-type": "text/html; charset=utf-8" } });
      }
    }
    reportHit(request, event);
    return NextResponse.next();
  }
  // Portale zarządzane z AI Stats nie mają własnego panelu. Akcje serwerowe i logowanie też tu trafiają, więc niczego nie zapiszą.
  const moved = externalAdminUrl();
  if (moved) return NextResponse.redirect(moved, 303);
  if (pathname === "/admin/login") return NextResponse.next();

  const secret = process.env.ADMIN_SESSION_SECRET;
  const admin =
    secret && secret.length >= 32 ? await verifySession(request.cookies.get(SESSION_COOKIE)?.value, secret) : null;
  if (!admin) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    // Strony publiczne (do liczenia botów), bez API i plików statycznych; robots.txt, sitemap.xml i llms.txt celowo w środku.
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpe?g|gif|webp|avif|svg|ico|css|js|map|woff2?|mp4|webm)$).*)",
  ],
};
