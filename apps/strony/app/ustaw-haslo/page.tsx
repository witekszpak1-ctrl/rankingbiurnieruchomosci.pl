import type { Metadata } from "next";
import { Em, Shell } from "@/components/ui/Shell";
import { adminLogin, MIN_PASSWORD, setupTokenOk } from "@/lib/admin-haslo";
import { isOperator, sessionEmail } from "@/lib/auth";
import { one, type SearchParams } from "@/lib/page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hasło administratora", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  dostep: "Ten link już nie działa. Hasło jest ustawione albo link jest niepoprawny.",
  login: "Login: 3-64 znaki, małe litery, cyfry albo . _ - @",
  krotkie: `Hasło musi mieć co najmniej ${MIN_PASSWORD} znaków.`,
  rozne: "Hasła się różnią. Wpisz to samo hasło dwa razy.",
};

/** Ustawienie loginu i hasła administratora: pierwszy raz z jednorazowego linku, potem z panelu po zalogowaniu. */
export default async function UstawHaslo({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const token = one(sp.t);
  const [existing, email] = await Promise.all([adminLogin(), sessionEmail()]);
  const operator = isOperator(email);
  const allowed = operator || (!existing && setupTokenOk(token));
  const error = ERRORS[one(sp.blad) ?? ""];

  return (
    <Shell narrow>
      <span className="ui-kicker">
        <span className="dot" />
        Panel operatora
      </span>
      <h1 className="ui-h1">
        <Em text={existing ? "Zmień *hasło*" : "Ustaw *login i hasło*"} />
      </h1>
      <p className="ui-lead">Tym loginem i hasłem zalogujesz się do panelu na stronie logowania.</p>
      <div className="ui-card ui-sec">
        {error && <p className="ui-msg ui-msg-err" style={{ marginBottom: 14 }}>{error}</p>}
        {!allowed ? (
          <p className="ui-msg ui-msg-err">
            Ten link już nie działa. Hasło jest ustawione albo link jest niepoprawny. <a href="/logowanie?tryb=haslo">Przejdź do logowania</a>.
          </p>
        ) : (
          <form className="ui-form" action="/api/haslo" method="post">
            {token && <input type="hidden" name="t" value={token} />}
            <label>
              Login
              <input name="login" autoComplete="username" maxLength={64} defaultValue={existing ?? ""} required autoFocus />
            </label>
            <label>
              Hasło (min. {MIN_PASSWORD} znaków)
              <input name="haslo" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} maxLength={200} required />
            </label>
            <label>
              Powtórz hasło
              <input name="haslo2" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} maxLength={200} required />
            </label>
            <button className="ui-btn ui-btn-wide" type="submit">
              Zapisz i zaloguj
            </button>
          </form>
        )}
      </div>
    </Shell>
  );
}
