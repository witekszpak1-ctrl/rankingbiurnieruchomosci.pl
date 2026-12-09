import { siteAccess } from "@/lib/panel";
import { telHref } from "@/lib/sites";
import { consentIds, needsConsent } from "@/lib/tracking";
import type { Site } from "@/lib/types";
import ChatWidget from "../chat/ChatWidget";
import { OrderPanel } from "../order/OrderPanel";
import { FlyiloBelka } from "../order/FlyiloBelka";
import { Phone, Plus } from "../Icons";
import { navIsDark, szVars } from "@/lib/szablon";
import { Emph } from "./Emph";
import { SzSkrypt } from "./SzSkrypt";
import "../../app/szablon.css";
import { SECTION_IDS } from "./Blocks";
import Consent from "./Consent";
import { DemoBar } from "./DemoBar";

export const WA_TEXT = "Dzień dobry, piszę ze strony internetowej.";

/**
 * Wspólna ramka publicznych podstron w stylu dem (Witek 9.12.2026): menu w kolorze tła logo, pełnoekranowe menu na telefonie,
 * ciemna stopka z gradientem marki, dolny pasek z przyciskami na telefonie, czat AI i panel zamówienia.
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
  const links = nav.filter((n) => n.id !== "kontakt").slice(0, 5);
  const href = (id: string) => (id === "oferty" ? `${base}/oferty` : `${base}/#${id}`);
  const logo = (h: number) =>
    c.logoUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={/^https?:\/\//.test(c.logoUrl) ? `/api/logo/${site.slug}` : c.logoUrl} alt={c.name} height={h} data-logo-fallback={c.name} />
    ) : (
      <span className="z-logo-t">{c.name}</span>
    );
  return (
    <div className="sf sz" data-nav={navIsDark(site.theme) ? "dark" : "light"} style={szVars(site.theme)}>
      {showBar && <DemoBar base={base} active="strona" demo={demo} paid={site.status === "kupiona"} />}
      <header className="z-nav" id="z-nav">
        <div className="z-w">
          <a className="z-logo" href={`${base}/`} aria-label={`${c.name} - strona główna`}>
            {logo(62)}
          </a>
          <ul>
            {links.map((n) => (
              <li key={n.id}>
                <a href={href(n.id)}>{n.label}</a>
              </li>
            ))}
            <li>
              <a href={`${base}/#kontakt`}>Kontakt</a>
            </li>
          </ul>
          {c.phone && (
            <a className="z-b z-b-red" href={telHref(c.phone)}>
              <Phone /> Zadzwoń
            </a>
          )}
          <button className="z-burger" id="z-burger" type="button" aria-label="Otwórz menu" aria-expanded="false" aria-controls="z-menu">
            <span />
            <span />
          </button>
        </div>
      </header>
      <div className="z-menu" id="z-menu" role="dialog" aria-label="Menu">
        <div className="z-top">
          <span className="z-logo">{logo(56)}</span>
          <button className="z-x" id="z-close" type="button" aria-label="Zamknij menu">
            <Plus />
          </button>
        </div>
        <nav>
          {nav.map((n) => (
            <a key={n.id} href={href(n.id)}>
              {n.label}
            </a>
          ))}
        </nav>
        {c.phone && (
          <div className="z-bottom">
            <a className="z-b z-b-red z-b-full" href={telHref(c.phone)}>
              Zadzwoń: {c.phone}
            </a>
          </div>
        )}
      </div>

      <main>{children}</main>

      <footer>
        <div className="z-w">
          <p className="z-brand">
            <Emph text={c.name.split(" ").length > 1 ? `${c.name.split(" ").slice(0, -1).join(" ")} *${c.name.split(" ").slice(-1)[0]}*` : c.name} />
          </p>
          <div className="z-cols">
            <div>
              <h4>Na stronie</h4>
              <ul>
                {nav.map((n) => (
                  <li key={n.id}>
                    <a href={href(n.id)}>{n.label}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Kontakt</h4>
              <ul>
                {c.phone && (
                  <li>
                    <a href={telHref(c.phone)}>{c.phone}</a>
                  </li>
                )}
                {c.email && (
                  <li>
                    <a href={`mailto:${c.email}`}>{c.email}</a>
                  </li>
                )}
                {c.address && <li>{c.address}</li>}
                {c.hours && <li>{c.hours}</li>}
              </ul>
            </div>
            <div>
              <h4>Informacje</h4>
              <ul>
                <li>
                  <a href={`${base}/polityka-prywatnosci`}>Polityka prywatności</a>
                </li>
                {cookies && (
                  <li>
                    <button type="button" className="foot-cookies" data-cookie-settings="">
                      Ustawienia cookies
                    </button>
                  </li>
                )}
                {site.industry === "nieruchomosci" && (
                  <li>
                    <a href={`${base}/blog`}>Poradnik</a>
                  </li>
                )}
              </ul>
            </div>
          </div>
          <div className="z-copy">
            <span>{site.status === "podglad" ? "Strona w wersji podglądu, niewidoczna w Google." : `© ${new Date().getFullYear()} ${c.name}`}</span>
            <span>Strona: flyilo</span>
          </div>
        </div>
      </footer>

      <div className="z-dock" id="z-dock">
        {c.phone ? (
          <a className="z-b z-b-red" href={telHref(c.phone)}>
            <Phone /> Zadzwoń
          </a>
        ) : null}
        <a className="z-b z-b-glass" href={`${base}/#f-hero`}>
          {ctaLabel}
        </a>
      </div>
      <SzSkrypt />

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
      {showBar && site.status !== "kupiona" && <FlyiloBelka slug={site.slug} />}
      {manage ? (
        <OrderPanel site={site} back={back} demo={demo} plan={access?.entry.stored?.plan} />
      ) : (
        site.status === "podglad" && <OrderPanel site={site} back={back} demo={false} guest />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
