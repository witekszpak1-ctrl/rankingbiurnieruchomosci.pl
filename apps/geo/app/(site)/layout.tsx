import Link from "next/link";
import type { ReactNode } from "react";

import { CookieConsent, CookieSettingsLink } from "@/components/CookieConsent";
import { ENGINE_LIST, EngineLogo } from "@/components/landing/EngineLogo";
import { Icon, Logo, LogoMark } from "@/components/ui/Icon";
import { CONTACT_EMAIL } from "@/lib/contact";

import "./landing.css";

/** Nagłówek i stopka stron publicznych AI Stats (strona główna, audyt, logowanie, program partnerski). */
export default function SiteLayout({ children }: { children: ReactNode }) {
  const year = new Date().getFullYear();
  return (
    <div className="site">
      <header className="site-h">
        <div className="wrap">
          <Link href="/" className="logo" aria-label="AI Stats, strona główna">
            <Logo size={32} />
          </Link>
          <nav className="site-nav" aria-label="Główna nawigacja">
            <Link href="/#jak">Jak to działa</Link>
            <Link href="/#asystenci">Asystenci AI</Link>
            <Link href="/#cennik">Cennik</Link>
            <Link href="/partner">Program partnerski</Link>
            <Link href="/kontakt">Kontakt</Link>
          </nav>
          <div className="site-cta">
            <Link href="/panel" className="site-acc">
              <Icon name="user" size={16} /> Moje konto
            </Link>
            <Link href="/rejestracja" className="btn ghost sm site-reg">
              Zarejestruj się
            </Link>
            <Link href="/audyt" className="btn sm">
              Sprawdź audyt <Icon name="arrow" size={14} />
            </Link>
            <details className="m-menu">
              <summary aria-label="Menu">
                <Icon name="menu" size={20} />
              </summary>
              <nav className="m-panel" aria-label="Menu na telefonie">
                <Link href="/#jak">Jak to działa</Link>
                <Link href="/#asystenci">Asystenci AI</Link>
                <Link href="/#cennik">Cennik</Link>
                <Link href="/partner">Program partnerski</Link>
                <Link href="/kontakt">Kontakt</Link>
                <span className="m-sep" role="presentation" />
                <Link href="/panel">
                  <Icon name="user" size={16} /> Moje konto
                </Link>
                <Link href="/rejestracja" className="btn block">
                  Zarejestruj się <Icon name="arrow" size={16} />
                </Link>
              </nav>
            </details>
          </div>
        </div>
      </header>
      {children}
      <footer className="site-f">
        <div className="wrap">
          <div className="f-cta">
            <div>
              <h2>Poczuj różnicę z AI Stats</h2>
              <p>Twoi klienci już pytają AI. Sprawdź, co słyszą.</p>
            </div>
            <Link href="/audyt" className="btn lg">
              Sprawdź za darmo <Icon name="arrow" size={18} />
            </Link>
          </div>
          <div className="f-line" role="presentation" />
          <div className="f-grid">
            <div className="f-brand">
              <Link href="/" className="f-mark" aria-label="AI Stats, strona główna">
                <LogoMark size={52} />
              </Link>
              <ul className="f-trust">
                <li>
                  <span><Icon name="clock" size={16} /></span> Każda liczba z datą pomiaru
                </li>
                <li>
                  <span><Icon name="shield" size={16} /></span> Tylko prawdziwe odpowiedzi AI
                </li>
              </ul>
              <div className="f-engines" aria-label="Asystenci AI w pomiarach">
                {ENGINE_LIST.filter((e) => !e.soon).map((e) => (
                  <span key={e.key} title={e.name}>
                    <EngineLogo engine={e.key} size={20} title={e.name} />
                  </span>
                ))}
              </div>
              <p className="hand f-hand">
                <svg width="30" height="34" viewBox="0 0 30 34" fill="none" aria-hidden="true">
                  <path d="M6 32C9 22 12 14 20 5M20 5l-8 2M20 5l1 8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                tak, pytamy wszystkie sześć
              </p>
            </div>
            <div>
              <h4>Produkt</h4>
              <Link href="/audyt">Darmowy audyt</Link>
              <Link href="/#jak">Jak to działa</Link>
              <Link href="/#asystenci">Asystenci AI</Link>
              <Link href="/#cennik">Cennik</Link>
            </div>
            <div>
              <h4>Program partnerski</h4>
              <Link href="/partner">Zasady</Link>
              <Link href="/partner/dolacz">Dołącz</Link>
            </div>
            <div>
              <h4>Konto</h4>
              <Link href="/logowanie">Logowanie</Link>
              <Link href="/rejestracja">Załóż konto</Link>
              <Link href="/panel">Moje konto</Link>
            </div>
            <div>
              <h4>Kontakt</h4>
              <Link href="/kontakt">Napisz do nas</Link>
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              <Link href="/#faq">Pytania</Link>
            </div>
          </div>
          <div className="f-bot">
            <span>© {year} AI Stats, aistats.pl</span>
            <span>Pomiary: ChatGPT, Claude, Gemini, Google AI Mode, Google AI Overview, Bing AI.</span>
            <CookieSettingsLink />
          </div>
        </div>
      </footer>
      <CookieConsent />
    </div>
  );
}
