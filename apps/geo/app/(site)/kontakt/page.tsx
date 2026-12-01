import Link from "next/link";

import { sendContactAction } from "@/app/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { CheckField, Field } from "@/components/site/forms";
import { Icon, type IconName } from "@/components/ui/Icon";
import { CONTACT_EMAIL, CONTACT_TOPICS, MESSAGE_MAX } from "@/lib/contact";

export const metadata = { title: "Kontakt" };

const SHORTCUTS: { icon: IconName; t: string; p: string; href: string; cta: string }[] = [
  { icon: "search", t: "Darmowy audyt", p: "Sprawdź, czy AI wymienia Twoją firmę, zanim do nas napiszesz.", href: "/audyt", cta: "Sprawdź audyt" },
  { icon: "gift", t: "Program partnerski", p: "Zasady, prowizje i kalkulator zarobków dla polecających.", href: "/partner", cta: "Zobacz program" },
  { icon: "info", t: "Najczęstsze pytania", p: "Jak mierzymy odpowiedzi AI, jak pewny jest wynik i kiedy ruszą pakiety.", href: "/#faq", cta: "Czytaj pytania" },
];

export default async function ContactPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const sent = Boolean(sp.wyslano);
  return (
    <main className="ct">
      <section className="ct-hero">
        <div className="lp-hero-bg" aria-hidden="true" />
        <div className="wrap ct-grid">
          <div className="ct-copy">
            <span className="lp-eyebrow">Kontakt</span>
            <h1 className="pp-h1">
              <span className="grad">Porozmawiajmy</span>
              <span>o widoczności w AI</span>
            </h1>
            <p className="lp-lead">
              Masz pytanie o audyt, pakiety albo program partnerski? Napisz przez formularz albo prosto na e-mail. Odpowiemy na
              adres, który podasz.
            </p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="ct-card ct-mail">
              <span className="ct-mail-ico">
                <Icon name="mail" size={22} />
              </span>
              <span>
                <small>Napisz do nas</small>
                <b>{CONTACT_EMAIL}</b>
              </span>
              <Icon name="arrow" size={18} />
            </a>
            <p className="hand ct-hand">
              <svg width="30" height="34" viewBox="0 0 30 34" fill="none" aria-hidden="true">
                <path d="M6 32C9 22 12 14 20 5M20 5l-8 2M20 5l1 8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              czytamy każdą wiadomość
            </p>
          </div>

          <div className="au-card ct-form-card">
            {sent ? (
              <div className="ct-sent" role="status">
                <span className="ct-sent-ico">
                  <Icon name="check" size={30} strokeWidth={2.6} />
                </span>
                <h2>Dzięki, wiadomość dotarła</h2>
                <p>Odpowiemy na adres e-mail z formularza. Jeśli sprawa jest pilna, napisz też na {CONTACT_EMAIL}.</p>
                <div className="ct-sent-cta">
                  <Link href="/audyt" className="btn">
                    Sprawdź darmowy audyt <Icon name="arrow" size={16} />
                  </Link>
                  <Link href="/kontakt" className="btn ghost">
                    Wyślij kolejną
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="au-card-h">
                  <h2>Napisz wiadomość</h2>
                  <p>Wszystkie pola poza firmą są wymagane.</p>
                </div>
                <Notice error={one(sp.error)} />
                <form action={sendContactAction} className="fx-form">
                  <div className="fx-row">
                    <Field label="Imię" icon="user">
                      <input name="name" type="text" required maxLength={120} autoComplete="name" placeholder="Jan" />
                    </Field>
                    <Field label="E-mail" icon="mail">
                      <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="ty@mojafirma.pl" />
                    </Field>
                  </div>
                  <div className="fx-row">
                    <Field label="Firma lub strona" icon="building" optional>
                      <input name="company" type="text" maxLength={200} autoComplete="organization" placeholder="mojafirma.pl" />
                    </Field>
                    <Field label="Temat" icon="tag">
                      <select name="topic" required defaultValue="">
                        <option value="" disabled>
                          Wybierz temat
                        </option>
                        {Object.entries(CONTACT_TOPICS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <label className="fx">
                    <span className="fx-l">Wiadomość</span>
                    <textarea name="message" required minLength={10} maxLength={MESSAGE_MAX} rows={6} placeholder="W czym możemy pomóc?" />
                  </label>
                  {/* Pułapka na boty: ukryte pole, ludzie go nie widzą i nie wypełniają. */}
                  <div className="ct-trap" aria-hidden="true">
                    <label>
                      Strona www
                      <input name="website" type="text" tabIndex={-1} autoComplete="off" />
                    </label>
                  </div>
                  <CheckField name="consent" required>Zgadzam się na użycie moich danych do odpowiedzi na tę wiadomość.</CheckField>
                  <button type="submit" className="btn lg block">
                    Wyślij wiadomość <Icon name="send" size={17} />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="section ct-short">
        <div className="wrap">
          <div className="ct-short-grid">
            {SHORTCUTS.map((s) => (
              <Link key={s.t} href={s.href} className="pp-card ct-short-card">
                <span className="pp-who-ico">
                  <Icon name={s.icon} size={22} />
                </span>
                <h3>{s.t}</h3>
                <p>{s.p}</p>
                <span className="ct-short-cta">
                  {s.cta} <Icon name="arrow" size={15} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
