import { siteAccess } from "@/lib/panel";
import { telHref, waHref } from "@/lib/sites";
import { consentIds, needsConsent } from "@/lib/tracking";
import type { Site } from "@/lib/types";
import ChatWidget from "../chat/ChatWidget";
import { OrderPanel } from "../order/OrderPanel";
import { FlyiloBelka } from "../order/FlyiloBelka";
import { Arrow, Mail, Menu, Phone, Pin, Whatsapp } from "../Icons";
import { SECTION_IDS } from "./Blocks";
import Consent from "./Consent";
import { DemoBar } from "./DemoBar";

export const WA_TEXT = "Dzień dobry, piszę ze strony internetowej.";

/**
 * Wspólna ramka publicznych podstron: pasek podglądu, pływające menu w kształcie pigułki, stopka,
 * przyklejone przyciski kontaktu na telefonie, czat AI i panel zamówienia.
 * Pasek podglądu i panel zamówienia widzi właściciel (i każdy na stronach demo), zwykły gość strony klienta już nie.
 */
export async function SiteFrame({ site, base, back, children }: { site: Site; base: string; back: string; children: React.ReactNode }) {
  const c = site.company;
  const access = await siteAccess(site.slug);
  const demo = access?.entry.demo ?? true;
  const manage = access?.manage ?? false;
  const showBar = manage || site.status === "podglad";
  const tracking = access?.entry.stored?.tracking ?? null;
  const cookies = needsConsent(tracking);
  const nav = site.blocks.map((b) => SECTION_IDS[b.type]).filter((x): x is { id: string; label: string } => Boolean(x));
  const hero = site.blocks.find((b) => b.type === "hero");
  const ctaLabel = hero?.type === "hero" ? hero.formTitle : "Napisz do nas";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": site.industry === "nieruchomosci" ? "RealEstateAgent" : "LocalBusiness",
    name: c.name,
    telephone: c.phone || undefined,
    email: c.email || undefined,
    address: { "@type": "PostalAddress", streetAddress: c.address ? c.address.split(",")[0] : undefined, addressLocality: c.city || undefined, addressCountry: "PL" },
    description: site.seo.description,
  };
  return (
    <div className="sf">
      {showBar && <DemoBar base={base} active="strona" demo={demo} paid={site.status === "kupiona"} />}
      <header className="nav" data-dluga-nazwa={c.name.length > 26 ? "" : undefined}>
        <div className="nav-in">
          <a className="logo" href={`${base}/`}>
            {c.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="logo-img" src={c.logoUrl} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="logo-mark">{c.logoText}</span>
            )}
            <span className="logo-name">{c.name}</span>
          </a>
          <nav className="nav-links" aria-label="Menu">
            {nav.slice(0, 5).map((n) => (
              <a key={n.id} href={n.id === "oferty" ? `${base}/oferty` : `${base}/#${n.id}`}>
                {n.label}
              </a>
            ))}
          </nav>
          <div className="nav-cta">
            {c.phone && (
              <a className="nav-phone" href={telHref(c.phone)} aria-label={`Zadzwoń: ${c.phone}`}>
                <Phone />
                <span>{c.phone}</span>
              </a>
            )}
            {c.whatsapp ? (
              <a className="nav-wa" href={waHref(c.whatsapp, WA_TEXT)} rel="noopener" target="_blank" aria-label="Napisz na WhatsApp">
                <Whatsapp />
                <span>WhatsApp</span>
              </a>
            ) : (
              <a className="nav-wa nav-wa-alt" href={`${base}/#f-hero`}>
                <Arrow />
                <span>{ctaLabel}</span>
              </a>
            )}
            <details className="nav-burger">
              <summary aria-label="Otwórz menu">
                <Menu />
              </summary>
              <div className="nav-mobile">
                {nav.map((n) => (
                  <a key={n.id} href={n.id === "oferty" ? `${base}/oferty` : `${base}/#${n.id}`}>
                    {n.label}
                  </a>
                ))}
                {c.phone && (
                  <a href={telHref(c.phone)}>
                    <Phone /> {c.phone}
                  </a>
                )}
              </div>
            </details>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="foot">
        <div className="wrap">
          <div className="foot-grid">
            <div>
              <div className="logo logo-light">
                {c.logoUrl && site.theme.design?.chrome === "ciemny" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="logo-img" src={c.logoUrl} alt="" referrerPolicy="no-referrer" loading="lazy" />
                ) : (
                  <span className="logo-mark">{c.logoText}</span>
                )}
                <span className="logo-name">{c.name}</span>
              </div>
              <p className="foot-about">{site.seo.description}</p>
            </div>
            <div>
              <h3>Kontakt</h3>
              <ul>
                {c.phone && (
                  <li>
                    <Phone />
                    <a href={telHref(c.phone)}>{c.phone}</a>
                  </li>
                )}
                {c.email && (
                  <li>
                    <Mail />
                    <a href={`mailto:${c.email}`}>{c.email}</a>
                  </li>
                )}
                {c.address && (
                  <li>
                    <Pin />
                    <span>{c.address}</span>
                  </li>
                )}
              </ul>
            </div>
            <div>
              <h3>Na stronie</h3>
              <ul>
                {nav.map((n) => (
                  <li key={n.id}>
                    <a href={n.id === "oferty" ? `${base}/oferty` : `${base}/#${n.id}`}>{n.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="foot-bottom">
            <span>{site.status === "podglad" ? "Strona w wersji podglądu, niewidoczna w Google." : `© ${new Date().getFullYear()} ${c.name}`}</span>
            <span>
              {c.hours}
              {c.hours ? " · " : ""}
              <a className="foot-cookies" href={`${base}/polityka-prywatnosci`}>
                Polityka prywatności
              </a>
              {cookies && (
                <>
                  {" · "}
                  <button type="button" className="foot-cookies" data-cookie-settings="">
                    Ustawienia cookies
                  </button>
                </>
              )}
            </span>
          </div>
        </div>
      </footer>

      <div className="mab">
        {c.whatsapp ? (
          <a className="mab-wa" href={waHref(c.whatsapp, WA_TEXT)} rel="noopener" target="_blank">
            <Whatsapp />
            WhatsApp
          </a>
        ) : c.phone ? (
          <a className="mab-wa mab-call" href={telHref(c.phone)}>
            <Phone />
            Zadzwoń
          </a>
        ) : null}
        <a className="mab-go" href={`${base}/#f-hero`}>
          {ctaLabel}
          <Arrow />
        </a>
      </div>

      <ChatWidget
        slug={site.slug}
        base={base}
        company={c.name}
        suggestions={
          site.industry === "nieruchomosci"
            ? ["Jakie usługi oferujecie?", "Ile kosztuje wycena?", "Jakie dokumenty są potrzebne do sprzedaży?", "Gdzie jest biuro?"]
            : ["Jakie usługi oferujecie?", "Ile to kosztuje?", "Jak się umówić?", "Gdzie jesteście?"]
        }
      />
      {cookies && tracking && <Consent slug={site.slug} company={c.name} ids={consentIds(tracking)} policyHref={`${base}/polityka-prywatnosci`} />}
      {showBar && site.status !== "kupiona" && <FlyiloBelka />}
      {manage ? (
        <OrderPanel site={site} back={back} demo={demo} plan={access?.entry.stored?.plan} />
      ) : (
        site.status === "podglad" && <OrderPanel site={site} back={back} demo={false} guest />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
