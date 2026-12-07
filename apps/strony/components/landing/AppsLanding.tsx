import { APP_IDEAS, APPS_CRM, APPS_CRM_SLIDES, APPS_FAQ, APPS_HERO, APPS_MODULES, APPS_OFFER, APPS_OFFER_TABS, APPS_PRICES, APPS_STEPS, APPS_VS, APPS_PROBLEMS, APPS_PROBLEMS_HEAD, APPS_CHAT_SUGG, QUALIFY, type AppShot } from "@/lib/aplikacje";
import { allProblems } from "@/lib/aplikacje-wiedza";
import { BRAND, REALIZATIONS } from "@/lib/landing";
import { OPERATOR } from "@/lib/operator";
import { Logo } from "../Logo";
import { Arrow, Book, Camera, Chart, ChatIcon, Check, Clock, Doc, Inbox, Key, Layout, Pen, Phone, Plus, Ruler, Spark, Users } from "../Icons";
import { Emph } from "../site/Emph";
import { Head, ShotFrame } from "./Landing";
import { AppsChat, ChatCarry } from "./AppsChat";
import { CrmShow } from "./CrmShow";
import { ProductTabs, type ProductTab } from "./ProductTabs";
import "./wiedza.css";
import "./landing.css";

const IDEA_ICON: Record<string, React.ReactNode> = {
  asystent: <ChatIcon />,
  crm: <Users />,
  oferty: <Doc />,
  zapytania: <Inbox />,
  dokumenty: <Book />,
  portal: <Key />,
  rezerwacje: <Clock />,
  raporty: <Chart />,
  kalkulatory: <Ruler />,
  integracje: <Layout />,
  teren: <Camera />,
  marketing: <Spark />,
};

const SHOT_ICON: Record<string, React.ReactNode> = {
  leady: <Users />,
  asystent: <ChatIcon />,
  content: <Camera />,
  reklamy: <Spark />,
  raporty: <Chart />,
  start: <Doc />,
  warianty: <Layout />,
  cena: <Check />,
  plan: <Clock />,
  tablica: <Inbox />,
};
const MODULE_TINT = ["t-blue", "t-mint", "t-sun", "t-lilac", "t-blue", "t-mint"];

function toTabs(list: AppShot[], chip: string, host: string): ProductTab[] {
  return list.map((t) => ({
    key: t.key,
    icon: SHOT_ICON[t.key],
    title: t.title,
    text: t.text,
    chip,
    shot: { src: `/landing/app-${t.img}.webp`, alt: t.alt, url: `${host}${t.url}`, width: 2560, height: 1600 },
  }));
}

const STEP_ICON = [<Pen key="p" />, <Phone key="t" />, <Layout key="l" />, <Check key="c" />];

/** Kafelki na orbicie w nagłówku: pierścień 1 (zewnętrzny) i 2 (wewnętrzny), kąt startowy w stopniach. */
const ORBIT = [
  { icon: <Spark />, label: "AI", ring: 1, a: 0 },
  { icon: <Users />, label: "CRM", ring: 1, a: 120 },
  { icon: <Doc />, label: "Oferty", ring: 1, a: 240 },
  { icon: <Inbox />, label: "Zapytania", ring: 2, a: 60 },
  { icon: <Chart />, label: "Raporty", ring: 2, a: 240 },
];

export type AppsState = { status: string | null };

function AskForm({ state }: { state: AppsState }) {
  if (state.status === "ok") {
    return (
      <div className="lp-ask lp-ask-done" role="status">
        <span className="lp-ask-ok">
          <Check />
        </span>
        <h3>Dziękujemy, mamy Twoje zapytanie</h3>
        <p>Odezwiemy się na podany e-mail albo telefon, żeby dopytać o szczegóły i podać cenę. Do niczego się nie zobowiązujesz.</p>
        <a className="lp-btn lp-btn-ghost" href="/aplikacje#zapytaj">
          Wyślij kolejne zapytanie
        </a>
      </div>
    );
  }
  return (
    <form className="lp-ask" action="/api/aplikacja" method="post">
      {state.status === "blad" && (
        <div className="err lp-ask-full" role="alert">
          Zaznacz, co zabiera Wam czas (albo opisz problem), i podaj imię oraz e-mail.
        </div>
      )}
      {state.status === "limit" && (
        <div className="err lp-ask-full" role="alert">
          Wysłano już kilka zapytań. Spróbuj za kilkanaście minut.
        </div>
      )}
      <div className="hp" aria-hidden="true">
        <label>
          Nie wypełniaj tego pola
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {QUALIFY.map((q) => (
        <fieldset className="lp-ask-full lp-q" key={q.name}>
          <legend>{q.label}</legend>
          <div className="lp-q-opts">
            {q.options.map((o) => (
              <label className="lp-q-opt" key={o}>
                <input type={q.multi ? "checkbox" : "radio"} name={q.name} value={o} />
                <span>{o}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label className="lp-ask-full">
        <span>
          Opisz problem własnymi słowami <small>(opcjonalnie, jeśli zaznaczyłeś problem wyżej)</small>
        </span>
        <textarea
          name="message"
          maxLength={4000}
          rows={4}
          placeholder="Np. Oferty dla klientów robimy w Wordzie po godzinie każda, a zapytania z maila i WhatsAppa giną, bo nikt nie wie, kto odpisał."
        />
      </label>
      <ChatCarry />
      <label>
        Imię
        <input name="name" required maxLength={120} autoComplete="given-name" />
      </label>
      <label>
        <span>
          Firma <small>(opcjonalnie)</small>
        </span>
        <input name="company" maxLength={160} autoComplete="organization" />
      </label>
      <label>
        E-mail
        <input name="email" type="email" required maxLength={160} autoComplete="email" />
      </label>
      <label>
        <span>
          Telefon <small>(opcjonalnie)</small>
        </span>
        <input name="phone" type="tel" inputMode="tel" maxLength={40} autoComplete="tel" placeholder="np. 600 100 200" />
      </label>
      <button className="lp-btn lp-btn-lg lp-ask-full" type="submit">
        Wyślij zapytanie
        <Arrow />
      </button>
      <p className="lp-ask-note lp-ask-full">
        Odezwiemy się w sprawie zapytania na podany e-mail albo telefon. Administratorem danych jest {OPERATOR.name}, szczegóły w{" "}
        <a href="/polityka-prywatnosci">polityce prywatności</a>.
      </p>
    </form>
  );
}

/** Strona sprzedażowa aplikacji na zamówienie (/aplikacje). Ten sam wygląd co strona główna, klasy lp-*. */
export function AppsLanding({ state }: { state: AppsState }) {
  return (
    <div className="lp">
      <header className="lp-h">
        <div className="lp-wrap lp-h-in">
          <a className="lp-logo" href="/" aria-label={`${BRAND.name}, strona główna`}>
            <Logo height={30} />
          </a>
          <nav className="lp-nav" aria-label="Menu">
            <a href="#co-robimy">Co robimy</a>
            <a href="#crm">Przykłady</a>
            <a href="#funkcje">Funkcje</a>
            <a href="#cena">Cena</a>
            <a href="#faq">Pytania</a>
            <a href="/aplikacje/problemy">Problemy firm</a>
          </nav>
          <a className="lp-h-login" href="/">
            Strony WWW
          </a>
          <a className="lp-btn lp-btn-sm" href="#zapytaj">
            Opisz pomysł
            <Arrow />
          </a>
        </div>
      </header>

      <main className="lp-ap-main">
        <section className="lp-hero lp-ap-hero" id="start">
          <div className="lp-hero-bg" />
          <div className="lp-wrap lp-hero-in">
            <div className="lp-hero-copy">
              <a className="lp-announce" href="#co-robimy">
                <span className="lp-new">Nowość</span>
                <span>Aplikacje AI i automatyzacje na zamówienie</span>
                <Arrow />
              </a>
              <h1 className="lp-h1">
                {APPS_HERO.h1.map((line) => (
                  <span key={line}>
                    <Emph text={line} />
                  </span>
                ))}
                <span className="lp-h1-sub">{APPS_HERO.h1Sub}</span>
              </h1>
              <p className="lp-lead">{APPS_HERO.lead}</p>
              <div className="lp-ap-cta">
                <a className="lp-btn lp-btn-lg" href="#zapytaj">
                  Opisz, czego potrzebujesz
                  <Arrow />
                </a>
                <a className="lp-btn lp-btn-lg lp-btn-ghost" href="#co-robimy">
                  Zobacz przykłady
                </a>
              </div>
              <ul className="lp-checks">
                <li>
                  <Check /> Bez przedpłat i zadatków
                </li>
                <li>
                  <Check /> Bez umów na start
                </li>
                <li>
                  <Check /> Płacisz, gdy aplikacja Ci pasuje
                </li>
                <li>
                  <Check /> Kod na własność
                </li>
              </ul>
            </div>
            <div className="lp-orbit" aria-hidden="true">
              <span className="lp-orbit-sweep" />
              <span className="lp-orbit-pulse" />
              <span className="lp-orbit-pulse lp-orbit-pulse-2" />
              {[1, 2].map((r) => (
                <div className={`lp-orbit-ring lp-orbit-ring-${r}`} key={r}>
                  {ORBIT.filter((o) => o.ring === r).map((o) => (
                    <span className="lp-orbit-arm" key={o.label} style={{ ["--a" as string]: `${o.a}deg` }}>
                      <span className="lp-orbit-tile">
                        {o.icon}
                        <em>{o.label}</em>
                      </span>
                    </span>
                  ))}
                </div>
              ))}
              <span className="lp-orbit-core">
                <span className="lp-core">
                  <b>AI</b>
                  <small>Twoja aplikacja</small>
                </span>
              </span>
            </div>
          </div>
        </section>

        <section className="lp-stats">
          <div className="lp-wrap">
            <div className="lp-stats-grid">
              <div>
                <b>0 zł</b>
                <span>płacisz z góry: bez przedpłat i zadatków</span>
              </div>
              <div>
                <b>0</b>
                <span>umów do podpisania, zanim zobaczysz aplikację</span>
              </div>
              <div>
                <b>10-30 tys.</b>
                <span>złotych za aplikację, która kosztowała kiedyś 100-500 tys. zł</span>
              </div>
              <div>
                <b>1</b>
                <span>formularz na start, bez specyfikacji i spotkań</span>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-sec lp-sec-tint" id="pomoc">
          <div className="lp-wrap">
            <Head eyebrow={APPS_PROBLEMS_HEAD.eyebrow} title={APPS_PROBLEMS_HEAD.title} text={APPS_PROBLEMS_HEAD.text} center />
            <div className="lp-help">
              <ol className="lp-probs">
                {APPS_PROBLEMS.map((p, i) => (
                  <li key={p.problem} className={`lp-prob t-${["blue", "sun", "lilac", "mint"][i % 4]}`}>
                    <b>{p.problem}</b>
                    <span>{p.solution}</span>
                    <em>{p.gain}</em>
                  </li>
                ))}
              </ol>
              <AppsChat suggestions={APPS_CHAT_SUGG} />
            </div>
            <div className="lp-probs-more">
              <a className="lp-btn lp-btn-ghost" href="/aplikacje/problemy">
                Zobacz {allProblems().length} problemów firm z rozwiązaniami i źródłami
                <Arrow />
              </a>
            </div>
          </div>
        </section>

        <section className="lp-sec" id="co-robimy">
          <div className="lp-wrap">
            <Head
              eyebrow="Co robimy"
              title="Aplikacje, które *odciążą Twoją firmę*"
              text="Kilka przykładów. Jeśli Twojego pomysłu tu nie ma, opisz go: robimy każdą aplikację na zamówienie."
              center
            />
            <div className="lp-ap-ideas">
              {APP_IDEAS.map((i, n) => (
                <article className={`lp-card lp-ap-idea ${i.tint} v-${(n % 6) + 1}`} key={i.key}>
                  <span className="lp-tile-ic">{IDEA_ICON[i.key]}</span>
                  <h3>{i.title}</h3>
                  <p>{i.text}</p>
                </article>
              ))}
            </div>
            <a className="lp-ap-more" href="#zapytaj">
              <span>
                <b>Masz inny pomysł?</b>
                <small>Opisz go własnymi słowami, a powiemy, jak go zrobimy i ile to będzie kosztować.</small>
              </span>
              <span className="lp-btn">
                Opisz pomysł
                <Arrow />
              </span>
            </a>
          </div>
        </section>

        <section className="lp-sec lp-dark cs-sec" id="crm">
          <div className="lp-wrap">
            <Head eyebrow={APPS_CRM.eyebrow} title={APPS_CRM.title} text={APPS_CRM.text} center light />
            <CrmShow slides={APPS_CRM_SLIDES} host={APPS_CRM.host} />
          </div>
        </section>

        <section className="lp-sec" id="oferty">
          <div className="lp-wrap">
            <Head eyebrow={APPS_OFFER.eyebrow} title={APPS_OFFER.title} text={APPS_OFFER.text} center />
            <div className="lp-product lp-ap-show">
              <ProductTabs tabs={toTabs(APPS_OFFER_TABS, APPS_OFFER.chip, APPS_OFFER.host)} />
            </div>
          </div>
        </section>

        <section className="lp-sec lp-dark" id="funkcje">
          <div className="lp-wrap">
            <Head
              eyebrow="Funkcje"
              title="Co może mieć *Twoja aplikacja*"
              text="Wszystko to działa już w naszych systemach. Wybierasz to, czego potrzebujesz, a my dopasowujemy to do Twojej firmy."
              center
              light
            />
            <div className="lp-ap-mods">
              {APPS_MODULES.map((m, i) => (
                <article className={`lp-card lp-ap-mod ${MODULE_TINT[i % MODULE_TINT.length]} v-${(i % 6) + 1}`} key={m.title}>
                  <h3>{m.title}</h3>
                  <ul>
                    {m.items.map((it) => (
                      <li key={it}>
                        <Check />
                        {it}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <a className="lp-ap-more" href="#zapytaj">
              <span>
                <b>Potrzebujesz czegoś podobnego?</b>
                <small>Napisz, które funkcje są dla Ciebie ważne. Resztę dopasujemy do tego, jak pracuje Twoja firma.</small>
              </span>
              <span className="lp-btn">
                Opisz pomysł
                <Arrow />
              </span>
            </a>
          </div>
        </section>

        <section className="lp-sec" id="dlaczego">
          <div className="lp-wrap">
            <Head eyebrow="Dlaczego taniej" title="Ta sama aplikacja. *Za ułamek ceny.*" center />
            <div className="lp-ap-vs">
              {[APPS_VS.before, APPS_VS.after].map((side, i) => (
                <article className={`lp-ap-side${i === 1 ? " lp-ap-side-us" : ""}`} key={side.title}>
                  <span className="lp-pill">{side.title}</span>
                  <b className="lp-ap-price">{side.price}</b>
                  <ul>
                    {side.points.map((p) => (
                      <li key={p}>
                        {i === 1 ? <Check /> : <span className="lp-ap-x" aria-hidden="true" />}
                        {p}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <p className="lp-ap-why">{APPS_VS.why}</p>
          </div>
        </section>

        <section className="lp-sec lp-dark" id="jak">
          <div className="lp-wrap">
            <Head eyebrow="Jak to działa" title="Od pomysłu *do działającej aplikacji*" text="Cztery kroki. Ryzyko jest po naszej stronie, nie po Twojej." light />
            <ol className="lp-steps">
              {APPS_STEPS.map((s, i) => (
                <li className={`lp-step ${s.tint}`} key={s.title}>
                  <div className="lp-step-top">
                    <span className="lp-pill">KROK {i + 1}</span>
                    <span className="lp-step-ic">{STEP_ICON[i]}</span>
                  </div>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lp-sec" id="cena">
          <div className="lp-wrap">
            <Head eyebrow="Cena" title="Płacisz za gotową aplikację, *nie za obietnice*" text="Tyle kosztują nasze aplikacje. Dokładną cenę podajemy po rozmowie, zanim zaczniemy pracę." center />
            <div className="lp-ap-prices">
              {APPS_PRICES.map((p, i) => (
                <div className={`lp-plan${i === 1 ? "" : " lp-plan-pro"}`} key={p.title}>
                  <div className="lp-plan-top">
                    <h3>{p.title}</h3>
                  </div>
                  <div className="lp-plan-price">
                    <b>{p.price}</b>
                  </div>
                  <p className="lp-plan-lead">{p.text}</p>
                  <a className={`lp-btn${i === 1 ? "" : " lp-btn-ghost"}`} href="#zapytaj">
                    Opisz, czego potrzebujesz
                    <Arrow />
                  </a>
                </div>
              ))}
            </div>
            <p className="lp-plan-note">Bez przedpłat, zadatków i umów na start. Jeśli gotowa aplikacja Ci nie pasuje, nic nie płacisz. Po zapłacie dostajesz kod na własność.</p>
          </div>
        </section>

        <section className="lp-sec lp-dark" id="realizacje">
          <div className="lp-wrap">
            <Head eyebrow="Realizacje" title="Serwisy, które *już zbudowaliśmy*" text="Działają na co dzień. Twoją aplikację zrobimy tak samo: z AI, szybko i bez zbędnych kosztów." light />
            <div className="lp-ex">
              {REALIZATIONS.map((r) => (
                <article className="lp-card lp-ex-card" key={r.host}>
                  <a className="lp-ex-shot" href={r.url} target="_blank" rel="noopener" aria-label={`${r.name}, otwiera się w nowej karcie`}>
                    <ShotFrame src={r.img} alt={`Strona ${r.name}`} url={r.host} />
                  </a>
                  <div className="lp-ex-body">
                    <div>
                      <span className="lp-ex-tag lp-ex-tag-real">Realizacja</span>
                      <h3>{r.name}</h3>
                      <p>{r.text}</p>
                    </div>
                    <div className="lp-ex-links">
                      <a className="lp-btn lp-btn-sm" href={r.url} target="_blank" rel="noopener">
                        Zobacz <Arrow />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-sec" id="faq">
          <div className="lp-wrap lp-faq-in">
            <Head eyebrow="Pytania" title="Najczęstsze *pytania*" text="Nie ma tu Twojego pytania? Napisz je w formularzu poniżej." />
            <div className="lp-faq">
              {APPS_FAQ.map((q) => (
                <details key={q.q}>
                  <summary>
                    {q.q}
                    <span className="lp-faq-ic">
                      <Plus />
                    </span>
                  </summary>
                  <p>{q.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-sec lp-final-sec" id="zapytaj">
          <div className="lp-wrap">
            <div className="lp-final lp-ap-final">
              <Head
                eyebrow="Niczym nie ryzykujesz"
                title="Powiedz nam, *czego potrzebujesz*"
                text="Zaznacz kilka odpowiedzi, to zajmie minutę. Dopytamy o szczegóły, podamy cenę i rozwiążemy problem. Zapłacisz dopiero, gdy będzie Ci pasować."
                light
                center
              />
              <AskForm state={state} />
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap lp-foot-in">
          <div>
            <a className="lp-logo" href="/" aria-label={`${BRAND.name}, strona główna`}>
              <Logo height={30} />
            </a>
            <p>Aplikacje AI, automatyzacje i systemy na zamówienie. Płacisz dopiero, gdy aplikacja Ci pasuje, i dostajesz jej kod na własność.</p>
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
                <a href="/">Nowa strona z panelem</a>
              </li>
            </ul>
          </div>
          <div>
            <h3>Na stronie</h3>
            <ul>
              <li>
                <a href="#co-robimy">Co robimy</a>
              </li>
              <li>
                <a href="#cena">Cena</a>
              </li>
              <li>
                <a href="#faq">Pytania</a>
              </li>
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

      <div className="lp-mab">
        <a className="lp-btn" href="#zapytaj">
          Opisz, czego potrzebujesz
          <Arrow />
        </a>
      </div>
    </div>
  );
}
