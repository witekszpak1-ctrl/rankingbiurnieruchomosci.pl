import { paymentSimulation } from "@/lib/config";
import { HOSTING_MONTHS, MIN_MONTHS, PLANS } from "@/lib/landing";
import { listOrders, ORDER_KINDS, type SitePlan } from "@/lib/store";
import { planLabel } from "@/lib/stripe";
import { formatDate } from "@/lib/text";
import type { Site } from "@/lib/types";
import { Check } from "../Icons";
import { Logo } from "../Logo";
import OrderDrawer from "./OrderDrawer";

const zl = (n: number) => `${n.toLocaleString("pl-PL")} zł`;

/** Boczny panel na stronie i w panelu admina: wybór pakietu i płatność, pytania, poprawki i rozmowa z nami. */
export async function OrderPanel({ site, back, demo, plan }: { site: Site; back: string; demo: boolean; plan?: SitePlan | null }) {
  const thread = (await listOrders(site.slug)).slice().reverse();
  const label = (k: string) => ORDER_KINDS.find((x) => x.id === k)?.label ?? k;
  const test = paymentSimulation();
  const plans = PLANS.map((p, i) => (
    <label className="od-plan" key={p.id}>
      {!demo && <input type="radio" name="plan" value={p.id} defaultChecked={i === 0} />}
      <span>
        <b>{p.name}</b>
        <em>
          {zl(p.price)} jednorazowo albo {zl(p.monthly)} / mies.
        </em>
        <small>{p.lead}</small>
      </span>
    </label>
  ));
  return (
    <OrderDrawer label="Zamów tę stronę">
      <div>
        <p className="od-kicker">Twoja nowa strona</p>
        {site.status === "kupiona" && !demo ? (
          <p className="od-paid">
            <Check /> Strona opłacona{planLabel(plan) ? `: ${planLabel(plan)}` : ""}. Dziękujemy!
          </p>
        ) : demo ? (
          <>
            <div className="od-plans">{plans}</div>
            <p className="od-note">To strona przykładowa. Darmową stronę dla swojej firmy zamówisz na stronie głównej, wpisując adres obecnej strony.</p>
          </>
        ) : (
          <form className="od-pay" action="/api/platnosc" method="post">
            <input type="hidden" name="slug" value={site.slug} />
            <input type="hidden" name="back" value={back} />
            <fieldset className="od-plans">
              <legend className="sr-only">Pakiet</legend>
              {plans}
            </fieldset>
            <fieldset className="kinds">
              <legend className="sr-only">Sposób płatności</legend>
              <label className="kind">
                <input type="radio" name="billing" value="jednorazowo" defaultChecked />
                <span>Jednorazowo</span>
              </label>
              <label className="kind">
                <input type="radio" name="billing" value="abonament" />
                <span>Abonament</span>
              </label>
            </fieldset>
            <label className="od-terms">
              <input type="checkbox" name="regulamin" value="tak" required />
              <span>
                Akceptuję{" "}
                <a href="/regulamin" target="_blank" rel="noopener">
                  regulamin
                </a>
                , w tym zasady abonamentu i odstąpienia od umowy.
              </span>
            </label>
            <button className="btn od-btn" type="submit">
              {test ? "Zapłać (tryb testowy)" : "Przejdź do płatności"}
            </button>
            <small>
              {test
                ? "Lokalny test: płatność zostanie oznaczona bez pobierania pieniędzy."
                : `Bezpieczna płatność przez Stripe. Jednorazowo: karta, BLIK lub Przelewy24, w cenie ${HOSTING_MONTHS} miesięcy utrzymania strony i panelu. Abonament: co miesiąc kartą, umowa na co najmniej ${MIN_MONTHS} miesięcy.`}
            </small>
          </form>
        )}
        <a className="od-ex" href="/#przyklady">
          <Logo height={28} />
          <span>
            <b>Zobacz nasze strony</b>
            <small>Przykłady stron, które zrobiliśmy</small>
          </span>
          <i aria-hidden>→</i>
        </a>
        <ul className="od-list">
          {PLANS[0].features.map((f) => (
            <li key={f}>
              <Check />
              {f}
            </li>
          ))}
        </ul>
      </div>

      <form className="f" action="/api/zamowienie" method="post">
        <input type="hidden" name="slug" value={site.slug} />
        <input type="hidden" name="back" value={back} />
        <fieldset className="kinds">
          <legend className="sr-only">Czego dotyczy wiadomość</legend>
          {ORDER_KINDS.map((k) => (
            <label className="kind" key={k.id}>
              <input type="radio" name="kind" value={k.id} defaultChecked={k.id === "kupuje"} />
              <span>{k.label}</span>
            </label>
          ))}
        </fieldset>
        <label htmlFor="od-message">
          Uwagi, pytanie albo lista poprawek
          <textarea id="od-message" name="message" maxLength={3000} placeholder="Np. zmieńcie zdjęcie w nagłówku, dodajcie zakładkę z ofertami najmu" />
        </label>
        <label htmlFor="od-name">
          Imię i nazwisko
          <input id="od-name" name="name" autoComplete="name" maxLength={120} />
        </label>
        <label htmlFor="od-email">
          E-mail do odpowiedzi
          <input id="od-email" name="email" type="email" autoComplete="email" required maxLength={160} />
        </label>
        <button className="btn od-btn" type="submit">
          Wyślij
        </button>
      </form>

      <section>
        <h3>Rozmowa z nami</h3>
        <div className="thread">
          <div className="tmsg tmsg-us">
            <b>Nasz zespół</b>
            <p>To podgląd strony przygotowanej z materiałów z Twojej obecnej strony. Napisz, co zmienić, zadaj pytanie albo zamów stronę. Odpowiemy na e-mail.</p>
          </div>
          {thread.map((m) => (
            <div className="tmsg tmsg-you" key={m.id}>
              <b>{label(m.kind)}</b> <small>{formatDate(new Date(m.createdAt))}</small>
              {m.message && <p>{m.message}</p>}
            </div>
          ))}
        </div>
      </section>
    </OrderDrawer>
  );
}
