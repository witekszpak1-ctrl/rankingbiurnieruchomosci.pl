import type { FormBlock, Site } from "@/lib/types";
import { Arrow } from "../Icons";

export type FormState = { ok: string | null; error: string | null; errorFor: string | null };

const ERRORS: Record<string, string> = {
  kontakt: "Podaj numer telefonu albo poprawny adres e-mail, żebyśmy mogli odpowiedzieć.",
  limit: "Wysłano już kilka zgłoszeń. Spróbuj za kilka minut albo zadzwoń.",
};

function Hidden({ site, back, source }: { site: Site; back: string; source: string }) {
  return (
    <>
      <input type="hidden" name="slug" value={site.slug} />
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="source" value={source} />
      <div className="hp" aria-hidden="true">
        <label>
          Nie wypełniaj tego pola
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
    </>
  );
}

function Status({ state, source }: { state: FormState; source: string }) {
  if (state.ok === source) {
    return (
      <div className="ok" role="status" data-lead-ok="">
        Dziękujemy, zgłoszenie dotarło. Skontaktujemy się w godzinach pracy biura.
      </div>
    );
  }
  if (state.error && state.errorFor === source) {
    return (
      <div className="err" role="alert">
        {ERRORS[state.error] ?? "Nie udało się wysłać formularza. Spróbuj ponownie."}
      </div>
    );
  }
  return null;
}

/** Informacja o danych pod formularzem: kto jest administratorem i link do polityki prywatności. */
function Consent({ site, policy }: { site: Site; policy?: string }) {
  return (
    <p className="consent">
      Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Administratorem danych jest {site.company.name}
      {policy ? (
        <>
          , szczegóły w <a href={policy}>polityce prywatności</a>.
        </>
      ) : (
        "."
      )}
    </p>
  );
}

/** Pełny formularz: imię, telefon, opcjonalnie e-mail i wiadomość. Zwykły POST, działa bez JavaScriptu. */
export function LeadForm(props: {
  site: Site;
  back: string;
  source: string;
  state: FormState;
  button: string;
  withEmail?: boolean;
  messageLabel?: string;
  /** Adres polityki prywatności strony (link w zdaniu o zgodzie). */
  policy?: string;
  /** Dodatkowe pola z formularza starej strony (np. metraż, lokalizacja); trafiają do treści zgłoszenia. */
  extra?: FormBlock["fields"];
}) {
  const { site, back, source, state, button, withEmail, messageLabel, policy, extra } = props;
  if (state.ok === source) return <Status state={state} source={source} />;
  const id = (n: string) => `${source}-${n}`;
  return (
    <form className="lf" action="/api/lead" method="post">
      <Status state={state} source={source} />
      <Hidden site={site} back={back} source={source} />
      <div className="lf-row">
        <label className="field" htmlFor={id("name")}>
          <span>Imię</span>
          <input id={id("name")} name="name" autoComplete="name" maxLength={120} placeholder="Jak się do Ciebie zwracać?" />
        </label>
        <label className="field" htmlFor={id("phone")}>
          <span>Telefon</span>
          <input id={id("phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel" required={!withEmail} maxLength={40} placeholder="np. 600 100 200" />
        </label>
      </div>
      {withEmail && (
        <label className="field" htmlFor={id("email")}>
          <span>E-mail</span>
          <input id={id("email")} name="email" type="email" autoComplete="email" maxLength={160} placeholder="twoj@email.pl" />
        </label>
      )}
      {extra && extra.length > 0 && (
        <div className="lf-extra">
          {extra.map((f, i) => {
            const fid = id(`x${i}`);
            const name = `pole:${f.label}`;
            if (f.type === "checkbox")
              return (
                <label className="field field-check" htmlFor={fid} key={fid}>
                  <input id={fid} name={name} type="checkbox" value="tak" required={f.required} /> <span>{f.label}</span>
                </label>
              );
            return (
              <label className="field" htmlFor={fid} key={fid}>
                <span>{f.label}</span>
                {f.type === "select" && f.options.length ? (
                  <select id={fid} name={name} required={f.required} defaultValue="">
                    <option value="" disabled>
                      Wybierz
                    </option>
                    {f.options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea id={fid} name={name} maxLength={500} rows={2} required={f.required} />
                ) : (
                  <input id={fid} name={name} type={f.type === "number" || f.type === "date" ? f.type : "text"} maxLength={200} required={f.required} />
                )}
              </label>
            );
          })}
        </div>
      )}
      <label className="field" htmlFor={id("message")}>
        <span>{messageLabel ?? "Wiadomość (opcjonalnie)"}</span>
        <textarea id={id("message")} name="message" maxLength={2000} rows={3} placeholder="Napisz kilka słów o swojej sprawie" />
      </label>
      <button className="sbtn sbtn-main sbtn-block sbtn-3d" type="submit">
        {button}
        <Arrow />
      </button>
      <Consent site={site} policy={policy} />
    </form>
  );
}

/** Krótki formularz: sam numer telefonu, do sekcji z wezwaniem do działania. */
export function PhoneForm({ site, back, source, state, button, policy }: { site: Site; back: string; source: string; state: FormState; button: string; policy?: string }) {
  if (state.ok === source) return <Status state={state} source={source} />;
  return (
    <div className="pf-wrap">
      <Status state={state} source={source} />
      <form className="pf" action="/api/lead" method="post">
        <Hidden site={site} back={back} source={source} />
        <label className="sr-only" htmlFor={`${source}-phone`}>
          Numer telefonu
        </label>
        <input id={`${source}-phone`} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="Twój numer telefonu" required maxLength={40} />
        <button className="sbtn sbtn-main sbtn-chip" type="submit">
          {button}
          <Arrow />
        </button>
      </form>
      <Consent site={site} policy={policy} />
    </div>
  );
}
