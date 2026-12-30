import Link from "next/link";

import { CookieSettingsLink } from "@/components/CookieConsent";
import { Logo, LogoMark } from "@/components/Logo";
import { MobileNav } from "@/components/MobileNav";
import { OWN_LAYOUT } from "@/components/portale/Region";
import { SubPage } from "@/components/portale/SubPage";
import { arrange, footerTree, type FooterPart } from "@/components/portale/uklad";
import { listCities } from "@/lib/catalog";
import { operator } from "@/lib/legal";
import { SITE_NAME } from "@/lib/format";
import { capitalize, currentPortal, firmPhrase } from "@/lib/portal";

export { Logo, LogoMark };

export function SiteHeader() {
  const { texts } = currentPortal();
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link className="brand" href="/" title={`${SITE_NAME}: strona główna`}>
          <Logo />
        </Link>
        <nav className="nav" aria-label="Główna nawigacja">
          {texts.headerNav.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Link className="header-cta" href="/#szukaj">
          {texts.headerCta}
        </Link>
        <MobileNav links={texts.mobileNav} cta={texts.headerCta} />
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const cities = await listCities().catch(() => []);
  const op = operator();
  const { texts } = currentPortal();
  const parts: Record<FooterPart, React.ReactNode> = {
    about: (
      <div className="footer-about">
        <Link className="brand" href="/" title={`${SITE_NAME}: strona główna`}>
          <Logo place="footer" />
        </Link>
        <p>{texts.footerAbout}</p>
      </div>
    ),
    cities: (
      <div>
        <h3>Miasta</h3>
        <ul>
          {cities.slice(0, 8).map((c) => (
            <li key={c.slug}>
              <Link href={`/${c.slug}`}>
                {`${capitalize(firmPhrase("few"))} `}
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ),
    catalog: (
      <div>
        <h3>Katalog</h3>
        <ul>
          {texts.footerCatalogLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    ),
    firms: (
      <div>
        <h3>{texts.footerForFirmsHeading}</h3>
        <ul>
          <li>
            <Link href="/dla-firm">Korekta lub usunięcie wpisu</Link>
          </li>
          <li>
            <Link href="/reklama">Reklama i niezależność</Link>
          </li>
          <li>
            <Link href="/bot">Informacje o robocie</Link>
          </li>
        </ul>
      </div>
    ),
    bottom: (
      <div className="wrap footer-bottom">
        <span>
          © {new Date().getFullYear()} {SITE_NAME}. Administrator serwisu: {op.name}
          {op.address && <>, {op.address}</>}
          {op.nip && <>, NIP {op.nip}</>}
          {op.regNo && <>, nr rej. {op.regNo}</>}
          {op.email && (
            <>
              , <a href={`mailto:${op.email}`}>{op.email}</a>
            </>
          )}
        </span>
        <nav className="footer-legal" aria-label="Informacje prawne">
          <Link href="/o-nas">O nas</Link>
          <Link href="/kontakt">Kontakt</Link>
          <Link href="/regulamin">Regulamin</Link>
          <Link href="/polityka-prywatnosci">Polityka prywatności</Link>
          <CookieSettingsLink />
        </nav>
      </div>
    ),
  };

  return (
    <footer className="site-footer">
      {OWN_LAYOUT ? (
        arrange(footerTree(), parts)
      ) : (
        <>
          <div className="wrap footer-grid">
            {parts.about}
            {parts.cities}
            {parts.catalog}
            {parts.firms}
          </div>
          {parts.bottom}
        </>
      )}
    </footer>
  );
}

export function PublicShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <>
      <SiteHeader />
      {OWN_LAYOUT && !wide ? (
        <main className="main-wide">
          <SubPage>{children}</SubPage>
        </main>
      ) : (
        <main className={wide ? "main-wide" : "wrap"}>{children}</main>
      )}
      <SiteFooter />
    </>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  // Dane pochodzą z naszej bazy, ale na wszelki wypadek neutralizujemy znak "<" w JSON-LD.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
