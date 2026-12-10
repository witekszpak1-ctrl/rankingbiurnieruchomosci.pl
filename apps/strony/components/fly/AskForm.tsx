import { dict } from "@/lib/i18n";
import { OPERATOR } from "@/lib/operator";
import type { Lang } from "@/lib/trasy";
import { Arrow, Check } from "../Icons";

export const ASK_PRODUCTS = ["aplikacja", "strona-3d", "strona", "nie-wiem"] as const;
export type AskProduct = (typeof ASK_PRODUCTS)[number];
export type AskState = { status: string | null };

/**
 * Formularz "Opisz, czego potrzebujesz" z wyborem produktu. Wysyła na istniejącą trasę /api/aplikacja
 * (pole-pułapka "website" zostaje), a ta wraca na adres z pola "back" z parametrem ?zapytanie=ok|blad|limit.
 * - product: produkt zaznaczony na start, back: adres tej strony (np. /pl albo /pl/strony-3d),
 * - children: dodatkowe pola podstrony (np. pytania kwalifikacyjne, ukryte pole rozmowy) wstawiane przed danymi kontaktowymi.
 */
export function AskForm({ lang, product, back, state, children }: { lang: Lang; product?: AskProduct; back: string; state: AskState; children?: React.ReactNode }) {
  const c = dict(lang).common;
  const t = c.form;
  const [noteStart, noteEnd = ""] = t.note.split("{operator}");

  if (state.status === "ok") {
    return (
      <div className="fl-form fl-form-done" role="status">
        <Check />
        <h3 className="fl-h3">{t.doneTitle}</h3>
        <p>{t.doneText}</p>
        <a className="fl-btn fl-btn--ghost" href={`${back}#zapytaj`}>
          {t.again}
        </a>
      </div>
    );
  }
  return (
    <form className="fl-form" action="/api/aplikacja" method="post">
      {state.status === "blad" && (
        <div className="fl-form-err fl-form-full" role="alert">
          {t.error}
        </div>
      )}
      {state.status === "limit" && (
        <div className="fl-form-err fl-form-full" role="alert">
          {t.limit}
        </div>
      )}
      <div className="hp" aria-hidden="true">
        <label>
          {t.trap}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="jezyk" value={lang} />
      <fieldset className="fl-form-full">
        <legend>{t.product}</legend>
        <div className="fl-pick">
          {ASK_PRODUCTS.map((p) => (
            <label key={p}>
              <input type="radio" name="produkt" value={p} defaultChecked={p === product} />
              {c.products[p]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="fl-form-full">
        {t.message}
        <textarea name="message" maxLength={4000} rows={5} placeholder={(product === "strona-3d" || product === "strona" ? t.placeholders[product] : null) ?? t.placeholder} required={!children} minLength={children ? undefined : 10} />
      </label>
      {children}
      <label>
        {t.name}
        <input name="name" required maxLength={120} autoComplete="given-name" />
      </label>
      <label>
        <span>
          {t.company} <small>({t.optional})</small>
        </span>
        <input name="company" maxLength={160} autoComplete="organization" />
      </label>
      <label>
        {t.email}
        <input name="email" type="email" required maxLength={160} autoComplete="email" />
      </label>
      <label>
        <span>
          {t.phone} <small>({t.optional})</small>
        </span>
        <input name="phone" type="tel" inputMode="tel" maxLength={40} autoComplete="tel" placeholder={t.phonePlaceholder} />
      </label>
      <button className="fl-btn fl-btn--lg fl-form-full" type="submit">
        {t.submit}
        <Arrow />
      </button>
      <p className="fl-form-note fl-form-full">
        {noteStart}
        {OPERATOR.name}
        {noteEnd} <a href="/polityka-prywatnosci">{t.privacy}</a>.
      </p>
    </form>
  );
}
