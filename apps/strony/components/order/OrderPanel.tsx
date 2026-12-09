import { PLANS, RATY, totalInstallments } from "@/lib/landing";
import { listOrders, ORDER_KINDS, type SitePlan } from "@/lib/store";
import { planLabel } from "@/lib/stripe";
import { formatDate } from "@/lib/text";
import type { Site } from "@/lib/types";
import { Check } from "../Icons";
import { Logo } from "../Logo";
import { oldSiteFor } from "@/lib/stara-strona";
import OrderDrawer from "./OrderDrawer";
import { RaportLink, StaraStrona } from "./StaraStrona";

const zl = (n: number) => `${n.toLocaleString("pl-PL")} zł`;

/** Boczny panel na stronie i w panelu admina: wybór pakietu i płatność, pytania, poprawki i rozmowa z nami. */
export async function OrderPanel({ site, back, demo, plan, guest = false }: { site: Site; back: string; demo: boolean; plan?: SitePlan | null; guest?: boolean }) {
  // guest: podgląd strony oglądany bez logowania (np. firma z linku w mailu) - bez płatności i bez historii rozmowy
  const thread = guest ? [] : (await listOrders(site.slug)).slice().reverse();
  const label = (k: string) => ORDER_KINDS.find((x) => x.id === k)?.label ?? k;
  // Jedna oferta (Witek 9.12.2026): kup jednorazowo 1 999 zł albo na raty 12 × 249 zł, ceny brutto, strona na własność. Nigdy "abonament".
  const p0 = PLANS[0];
  const old = site.status === "kupiona" ? null : await oldSiteFor({ slug: site.slug });
  const ceny = (radio: boolean) => (
    <div className="od-ceny">
      {[
        { v: "jednorazowo", top: "Kup jednorazowo", kw: zl(p0.price), dol: "brutto, bez dodatkowych opłat miesięcznych" },
        { v: "abonament", top: "Kup na raty", kw: `${RATY} × ${zl(p0.monthly)}`, dol: `brutto, razem ${zl(totalInstallments(p0))}. Po ${RATY} miesiącach koniec płatności` },
      ].map((c, i) => (
        <label className={`od-cena${i === 0 ? " on" : ""}`} key={c.v}>
          {radio && <input type="radio" name="billing" form="od-form" value={c.v} defaultChecked={i === 0} />}
          <small>{c.top}</small>
          <b>{c.kw}</b>
          <span>{c.dol}</span>
        </label>
      ))}
      <p className="od-wl">W obu wariantach kupujesz stronę na własność. To nie wynajem ani abonament.</p>
    </div>
  );
  return (
    <OrderDrawer label="Zamów tę stronę">
      <div>
        <p className="od-kicker">Twoja nowa strona jest już gotowa!</p>
        {old && (
          <>
            <h3 className="fso-h">Analiza Twojej starej strony</h3>
            <StaraStrona old={old} />
          </>
        )}
        {site.status === "kupiona" && !demo ? (
          <p className="od-paid">
            <Check /> Strona opłacona{planLabel(plan) ? `: ${planLabel(plan)}` : ""}. Dziękujemy!
          </p>
        ) : (
          <>
            {ceny(true)}
            <a className="btn od-chce" href="#od-form">
              Chcę tę stronę
            </a>
            <p className="od-note">
              {demo
                ? "To strona przykładowa. Darmową stronę dla swojej firmy zamówisz na stronie głównej, wpisując adres obecnej strony."
                : "Wybierz wariant, zaznacz \u201eKupuję stronę\u201d albo zadaj pytanie i wyślij. Odezwiemy się, a płatność ustalimy z Tobą."}
            </p>
          </>
        )}
        <p className="od-ai">
          <b>✦ Przyjazna Google i AI</b>
          Zbudowana tak, żeby Google i czaty AI (ChatGPT, Gemini) łatwo ją rozumiały i polecały Twoją firmę klientom.
        </p>
        <a className="od-ex" href="/#przyklady" target="_blank" rel="noopener">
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

      <form className="f" id="od-form" action={guest ? "/api/demo-zamowienie" : "/api/zamowienie"} method="post">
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
        {guest && (
          <label htmlFor="od-phone">
            Telefon
            <input id="od-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} />
          </label>
        )}
        <label htmlFor="od-email">
          E-mail do odpowiedzi
          <input id="od-email" name="email" type="email" autoComplete="email" required={!guest} maxLength={160} />
        </label>
        {guest && <input className="sr-only" name="website" tabIndex={-1} autoComplete="off" aria-hidden />}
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
      {old && <RaportLink old={old} />}
    </OrderDrawer>
  );
}
