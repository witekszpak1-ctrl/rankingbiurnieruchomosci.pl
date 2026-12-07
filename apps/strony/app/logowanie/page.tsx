import type { Metadata } from "next";
import { Em, LogoutButton, Shell } from "@/components/ui/Shell";
import { isOperator, loginAvailable, pendingEmail, sessionEmail } from "@/lib/auth";
import { mailPreview, siteUrl } from "@/lib/config";
import { lastTestCode } from "@/lib/mail";
import { one, type SearchParams } from "@/lib/page";
import { sitesOwnedBy } from "@/lib/store";
import { maskEmail } from "@/lib/text";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Logowanie", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  email: "Wpisz poprawny adres e-mail.",
  limit: "Za dużo prób w krótkim czasie. Spróbuj ponownie za kilkanaście minut.",
  zly: "Kod się nie zgadza. Sprawdź go i wpisz jeszcze raz.",
  wygasl: "Kod wygasł. Wyślij nowy.",
  brak: "Nie ma aktywnego kodu dla tego adresu. Wyślij nowy.",
  sesja: "Minęło za dużo czasu. Wpisz adres e-mail jeszcze raz.",
  wylaczone: "Logowanie jest chwilowo wyłączone. Spróbuj później.",
  haslo: "Login albo hasło się nie zgadza.",
};

function cleanNext(v: string | null): string {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.includes("\\") || v.length > 200) return "/logowanie";
  return v;
}

/** Logowanie kodem z maila: dla właścicieli stron (ich panel) i dla nas (panel operatora). */
export default async function Logowanie({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const dalej = cleanNext(one(sp.dalej));
  const error = ERRORS[one(sp.blad) ?? ""];
  const [email, pending, available] = await Promise.all([sessionEmail(), pendingEmail(), loginAvailable()]);

  if (email) {
    const owned = await sitesOwnedBy(email);
    const operator = isOperator(email);
    return (
      <Shell narrow right={<LogoutButton />}>
        <span className="ui-kicker">
          <span className="dot" />
          Zalogowano
        </span>
        <h1 className="ui-h1">
          <Em text="Witaj *ponownie*" />
        </h1>
        <p className="ui-lead">Jesteś zalogowany jako {email}.</p>
        <div className="ui-card ui-sec">
          {dalej !== "/logowanie" && (
            <p style={{ marginBottom: 16 }}>
              <a className="ui-btn ui-btn-wide" href={dalej}>
                Przejdź dalej
              </a>
            </p>
          )}
          {operator && (
            <p style={{ marginBottom: 12 }}>
              <a className="ui-btn-o" href="/admin">
                Panel operatora
              </a>
            </p>
          )}
          {owned.length > 0 ? (
            <>
              <h2 className="ui-h2" style={{ fontSize: 20 }}>
                Twoje strony
              </h2>
              <ul className="ui-finds" style={{ marginTop: 10 }}>
                {owned.map((s) => (
                  <li className="ui-find" key={s.site.slug} style={{ gridTemplateColumns: "1fr auto", alignItems: "center" }}>
                    <div>
                      <b>{s.site.company.name}</b>
                      <p>{s.site.status === "kupiona" ? "Opłacona" : "Podgląd"}</p>
                    </div>
                    <a className="ui-btn-o" href={`${siteUrl("", s.site.slug)}/panel`}>
                      Panel
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            !operator && <p className="ui-muted">Na tym adresie nie ma jeszcze żadnej strony.</p>
          )}
        </div>
      </Shell>
    );
  }

  if (one(sp.tryb) === "haslo") {
    return (
      <Shell narrow>
        <span className="ui-kicker">
          <span className="dot" />
          Panel operatora
        </span>
        <h1 className="ui-h1">
          <Em text="Zaloguj się *loginem i hasłem*" />
        </h1>
        <div className="ui-card ui-sec">
          {error && <p className="ui-msg ui-msg-err" style={{ marginBottom: 14 }}>{error}</p>}
          <form className="ui-form" action="/api/logowanie/haslo" method="post">
            <label>
              Login
              <input name="login" autoComplete="username" maxLength={64} required autoFocus />
            </label>
            <label>
              Hasło
              <input name="haslo" type="password" autoComplete="current-password" maxLength={200} required />
            </label>
            <button className="ui-btn ui-btn-wide" type="submit">
              Zaloguj
            </button>
          </form>
        </div>
        <p className="ui-small" style={{ marginTop: 18 }}>
          <a href="/logowanie">Logowanie kodem z maila (właściciele stron)</a>
        </p>
      </Shell>
    );
  }

  const codeStep = one(sp.krok) === "kod" && pending;
  const testCode = codeStep && mailPreview() ? await lastTestCode(pending) : null;

  return (
    <Shell narrow>
      <span className="ui-kicker">
        <span className="dot" />
        Logowanie bez hasła
      </span>
      <h1 className="ui-h1">
        <Em text={codeStep ? "Wpisz *kod* z maila" : "Zaloguj się *kodem*"} />
      </h1>
      <p className="ui-lead">
        {codeStep
          ? `Jeśli adres ${maskEmail(pending)} ma u nas stronę albo dostęp do panelu, wysłaliśmy na niego 6-cyfrowy kod. Jest ważny 10 minut.`
          : "Wpisz adres e-mail, na który zamówiłeś stronę. Wyślemy na niego jednorazowy kod."}
      </p>

      <div className="ui-card ui-sec">
        {error && <p className="ui-msg ui-msg-err" style={{ marginBottom: 14 }}>{error}</p>}
        {one(sp.info) === "wyslano" && <p className="ui-msg ui-msg-ok" style={{ marginBottom: 14 }}>Wysłaliśmy nowy kod.</p>}
        {!available ? (
          <p className="ui-msg ui-msg-err">Logowanie jest chwilowo wyłączone. Spróbuj później.</p>
        ) : codeStep ? (
          <>
            {testCode && (
              <p className="ui-test" style={{ marginBottom: 14 }}>
                Tryb testowy (poczta nie jest jeszcze podłączona): kod to <b>{testCode}</b>
              </p>
            )}
            <form className="ui-form" action="/api/logowanie" method="post">
              <input type="hidden" name="action" value="kod" />
              <input type="hidden" name="dalej" value={dalej} />
              <label>
                Kod z maila
                <input className="ui-code" name="kod" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus />
              </label>
              <button className="ui-btn ui-btn-wide" type="submit">
                Zaloguj
              </button>
            </form>
            <form action="/api/logowanie" method="post" style={{ marginTop: 14, display: "flex", gap: 14, flexWrap: "wrap" }}>
              <input type="hidden" name="action" value="ponow" />
              <input type="hidden" name="dalej" value={dalej} />
              <button className="ui-link" type="submit">
                Wyślij kod jeszcze raz
              </button>
              <a className="ui-link" href={`/logowanie?dalej=${encodeURIComponent(dalej)}`}>
                Inny adres
              </a>
            </form>
          </>
        ) : (
          <form className="ui-form" action="/api/logowanie" method="post">
            <input type="hidden" name="action" value="wyslij" />
            <input type="hidden" name="dalej" value={dalej} />
            <label>
              Adres e-mail
              <input name="email" type="email" autoComplete="email" maxLength={254} required autoFocus />
            </label>
            <button className="ui-btn ui-btn-wide" type="submit">
              Wyślij kod
            </button>
          </form>
        )}
      </div>
      <p className="ui-small" style={{ marginTop: 18 }}>
        <a href="/logowanie?tryb=haslo">Logowanie loginem i hasłem (administrator)</a>. Nie masz jeszcze strony? <a href="/">Zamów darmową analizę i nową stronę</a>. <a href="/regulamin">Regulamin</a>. <a href="/polityka-prywatnosci">Polityka prywatności</a>.
      </p>
    </Shell>
  );
}
