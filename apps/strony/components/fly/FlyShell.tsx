import { dict } from "@/lib/i18n";
import { READY_LANGS, ROUTES, href, type Lang, type RouteKey } from "@/lib/trasy";
import { Arrow } from "../Icons";
import { Logo } from "../Logo";
import { LangLinks, StickyCta } from "./FlyClient";
import "./fly.css";

export type FlyActive = "aplikacje" | "strony-3d" | "strony" | "realizacje" | "cennik";

/** Adres tej samej strony w innym języku (do przełącznika). Gdy strona nie istnieje w danym języku: strona główna. */
function sameIn(lang: Lang, route: RouteKey): string {
  const slug = ROUTES[route][lang];
  return slug ? `/${lang}/${slug}` : `/${lang}`;
}

/** Główny przycisk "Opisz, czego potrzebujesz". Atrybut data-fl-cta chowa dolny pasek na telefonie, gdy przycisk widać. */
export function Cta({ lang, to = "#zapytaj", className = "", lime }: { lang: Lang; to?: string; className?: string; lime?: boolean }) {
  return (
    <a className={`fl-btn${lime ? " fl-btn--lime" : ""} ${className}`.trim()} href={to} data-fl-cta>
      {dict(lang).common.cta}
      <Arrow />
    </a>
  );
}

/**
 * Wspólna rama stron sprzedażowych: pasek obietnicy, nagłówek z menu i przełącznikiem języka, treść, stopka
 * i dolny pasek z jednym przyciskiem na telefonie.
 * - active: podświetlona pozycja menu,
 * - route: klucz tej strony w lib/trasy.ts (przełącznik języka prowadzi do tej samej strony w innym języku),
 * - cta: dokąd prowadzi główny przycisk (domyślnie formularz #zapytaj na tej samej stronie),
 * - tone "lime": nagłówek na limonkowym tle (strona z limonkowym pierwszym ekranem), pasek obietnicy wtedy czarny.
 */
export function FlyShell({ lang, active, route, cta = "#zapytaj", tone, children }: { lang: Lang; active?: FlyActive; route: RouteKey; cta?: string; tone?: "lime"; children: React.ReactNode }) {
  const t = dict(lang).common;
  const nav: { key: FlyActive; label: string; to: string }[] = [
    { key: "aplikacje", label: t.nav.apps, to: href(lang, "aplikacje") },
    { key: "strony-3d", label: t.nav.s3d, to: href(lang, "strony-3d") },
    ...(ROUTES.strony[lang] !== null ? [{ key: "strony" as const, label: t.nav.sites, to: href(lang, "strony") }] : []),
    { key: "realizacje", label: t.nav.work, to: href(lang, "realizacje") },
    { key: "cennik", label: t.nav.pricing, to: href(lang, "home", "cennik") },
  ];
  const langs = READY_LANGS.map((l) => ({ lang: l, to: sameIn(l, route) }));
  const links = nav.map((n) => (
    <a key={n.key} href={n.to} aria-current={active === n.key ? "page" : undefined}>
      {n.label}
    </a>
  ));

  return (
    <div className="fl">
      <p className={`fl-bar${tone === "lime" ? " fl-bar--dark" : ""}`}>{t.bar}</p>
      <header className={`fl-top${tone === "lime" ? " fl-top--lime" : ""}`}>
        <div className="fl-wrap fl-top-in">
          <a className="fl-logo" href={href(lang, "home")} aria-label={t.nav.home}>
            <Logo height={30} />
          </a>
          <nav className="fl-nav" aria-label={t.nav.label}>
            {links}
          </nav>
          <div className="fl-top-side">
            {langs.length > 1 && <LangLinks current={lang} langs={langs} label={t.nav.lang} />}
            <a className="fl-login" href="/logowanie">
              {t.login}
            </a>
            <Cta lang={lang} to={cta} className="fl-btn--sm" />
            <details className="fl-menu">
              <summary>
                <span className="fl-menu-ico" aria-hidden="true" />
                {t.nav.menu}
              </summary>
              <nav className="fl-menu-panel" aria-label={t.nav.label}>
                {links}
                <a href="/logowanie">{t.login}</a>
                {langs.length > 1 && <LangLinks current={lang} langs={langs} label={t.nav.lang} />}
              </nav>
            </details>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="fl-foot">
        <div className="fl-wrap fl-foot-in">
          <div>
            <a className="fl-logo" href={href(lang, "home")} aria-label={t.nav.home}>
              <Logo height={30} />
            </a>
            <p>{t.foot.lead}</p>
          </div>
          <div>
            <h2>{t.foot.products}</h2>
            <ul>
              <li>
                <a href={href(lang, "aplikacje")}>{t.nav.apps}</a>
              </li>
              <li>
                <a href={href(lang, "problemy")}>{t.foot.problems}</a>
              </li>
              <li>
                <a href={href(lang, "strony-3d")}>{t.nav.s3d}</a>
              </li>
              {ROUTES.strony[lang] !== null && (
                <li>
                  <a href={href(lang, "strony")}>{t.nav.sites}</a>
                </li>
              )}
              <li>
                <a href={href(lang, "realizacje")}>{t.nav.work}</a>
              </li>
            </ul>
          </div>
          <div>
            <h2>{t.foot.info}</h2>
            <ul>
              <li>
                <a href="/regulamin">{t.foot.terms}</a>
              </li>
              <li>
                <a href="/polityka-prywatnosci">{t.foot.privacy}</a>
              </li>
              <li>
                <a href="/logowanie">{t.login}</a>
              </li>
            </ul>
          </div>
        </div>
      </footer>

      <StickyCta to={cta} label={t.cta} />
    </div>
  );
}
