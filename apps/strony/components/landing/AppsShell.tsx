import { BRAND } from "@/lib/landing";
import { Logo } from "../Logo";
import { SiteHeader } from "./Landing";
import "./landing.css";
import "./wiedza.css";

export { Md } from "./Md";

/** Wspólna rama podstron aplikacji (/aplikacje/problemy): nagłówek i stopka. */
export function AppsShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="lp lp-wz">
      <SiteHeader active="aplikacje" />

      <main>{children}</main>

      <footer className="lp-foot">
        <div className="lp-wrap lp-foot-in">
          <div>
            <a className="lp-logo" href="/" aria-label={`${BRAND.name}, strona główna`}>
              <Logo height={30} />
            </a>
            <p>Nie tyle budujemy aplikacje, co rozwiązujemy problemy firm. Płacisz dopiero, gdy rozwiązanie Ci pasuje, i dostajesz jego kod na własność.</p>
          </div>
          <div>
            <h3>Usługi</h3>
            <ul>
              <li>
                <a href="/aplikacje">Aplikacje na zamówienie</a>
              </li>
              <li>
                <a href="/aplikacje/problemy">Problemy, które rozwiązujemy</a>
              </li>
              <li>
                <a href="/pl/strony">Nowa strona z panelem</a>
              </li>
            </ul>
          </div>
          <div>
            <h3>Informacje</h3>
            <ul>
              <li>
                <a href="/regulamin">Regulamin</a>
              </li>
              <li>
                <a href="/polityka-prywatnosci">Polityka prywatności</a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
