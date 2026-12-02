import Link from "next/link";
import { redirect } from "next/navigation";

import { auditFormAction } from "@/app/actions";
import { DailyBars, EngineDonut, EngineShareList } from "@/components/landing/charts";
import { ENGINE_LIST, EngineLogo } from "@/components/landing/EngineLogo";
import { ChatMock, EngineStack, Orbit, ProductPreview } from "@/components/landing/sections";
import { Notice, one, type SP } from "@/components/Notice";
import { WaitlistForm } from "@/components/WaitlistForm";
import { Icon, LogoMark } from "@/components/ui/Icon";
import { Card } from "@/components/ui/ui";
import { formatInt } from "@/lib/chart";
import { currentTerms } from "@/lib/affiliate-repo";
import { currentUser } from "@/lib/auth";
import { demoLanding } from "@/lib/landing-demo";
import { loadLanding } from "@/lib/landing-repo";
import { formatPlanPrice, loadPublicPlans } from "@/lib/plans";

export const dynamic = "force-dynamic";

const FAQ = [
  {
    q: "Skąd wiecie, co mówią asystenci AI?",
    a: "Zadajemy asystentom AI pytania, które zadaliby Twoi klienci (np. „jakie biuro nieruchomości polecacie w moim mieście?”), i zapisujemy odpowiedzi razem z datą pomiaru. Liczymy tylko to, co asystent faktycznie zwrócił, bez własnych szacunków.",
  },
  {
    q: "Jakie platformy mierzycie?",
    a: "W pomiarach pytamy ChatGPT, Claude, Gemini, Google AI Mode, Google AI Overview i Bing AI. Perplexity dodamy wkrótce. Darmowy audyt pokazuje cotygodniowe pomiary dla Twojego miasta, a gdy ich nie mamy, zadaje asystentom pytania na żywo, od razu po wpisaniu adresu.",
  },
  {
    q: "Jak pewny jest wynik?",
    a: "Każdy wskaźnik pokazujemy z liczbą odpowiedzi i datami pomiaru. Gdy próba jest mniejsza niż 10 odpowiedzi, piszemy, że danych jest za mało, zamiast podawać procent.",
  },
  {
    q: "Czy audyt jest naprawdę bezpłatny?",
    a: "Tak, bez rejestracji i bez podawania maila. Wpisujesz adres strony i dostajesz wynik. Z jednego adresu IP można zrobić 3 darmowe analizy na dobę.",
  },
  {
    q: "Kiedy ruszą płatne pakiety?",
    a: "Płatności jeszcze nie działają. Zapisz się na listę oczekujących, a napiszemy jedną wiadomość, gdy pakiety będą dostępne.",
  },
  {
    q: "Czy mogę zarabiać na poleceniach?",
    a: "Tak. Program partnerski wypłaca prowizję od każdej płatności poleconego klienta, tak długo, jak klient płaci. Zasady są na stronie programu.",
  },
];

const STEPS = [
  {
    n: "01",
    t: "Wpisujesz adres strony",
    p: "Czytamy stronę główną: nazwę firmy, miasto i branżę. Nie musisz zakładać konta ani podawać maila.",
    tone: "blue",
  },
  {
    n: "02",
    t: "Pokazujemy odpowiedzi AI",
    p: "Ile razy asystenci wymieniają Twoją firmę, kogo wymieniają częściej i jakie strony cytują. Wszystko z datą pomiaru.",
    tone: "sun",
  },
  {
    n: "03",
    t: "Dostajesz plan działań",
    p: "Krótka lista wniosków, które wynikają wyłącznie z liczb w raporcie, bez obietnic i zgadywania.",
    tone: "lilac",
  },
];

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  // Właściciel, który wpisze sam adres domeny, ma trafić prosto do pulpitu (to domena do zarządzania rankingami).
  const me = await currentUser().catch(() => null);
  if (me?.isAdmin) redirect("/admin");
  const [loaded, plans, terms] = await Promise.all([loadLanding(), loadPublicPlans(), currentTerms().catch(() => null)]);
  // Podgląd wyglądu na komputerze bez bazy: liczby przykładowe z wyraźnym paskiem. Na produkcji nigdy.
  const data = loaded ?? (process.env.NODE_ENV === "development" ? demoLanding() : null);
  const live = data?.live ?? null;
  const ratePct = terms ? terms.rateBps / 100 : 20;
  const saved = Boolean(sp.zapisano);
  const err = one(sp.error);
  return (
    <main className="lp">
      {data?.demo ? (
        <div className="demo-bar">
          <Icon name="info" size={15} /> Podgląd lokalny bez połączenia z bazą: liczby na tej stronie są przykładowe. Na aistats.pl
          będą prawdziwe dane z pomiarów.
        </div>
      ) : null}
      {saved || err ? (
        <div className="wrap" style={{ paddingTop: 16 }}>
          <Notice error={err} ok={saved ? "Zapisane. Napiszemy, gdy pakiety będą gotowe." : null} />
        </div>
      ) : null}

      <section className="lp-hero">
        <div className="lp-hero-bg" aria-hidden="true" />
        <div className="wrap lp-hero-in">
          <Orbit />
          <div className="lp-hero-copy">
            <Link href="/audyt" className="lp-announce">
              <span className="lp-new">Nowość</span>
              ChatGPT, Claude i Gemini w jednym raporcie
              <Icon name="arrow" size={16} />
            </Link>
            <h1 className="lp-h1">
              <span className="grad">Czy AI poleca</span>
              <span>Twoją firmę?</span>
            </h1>
            <p className="lp-lead">
              Klienci coraz częściej pytają asystentów AI, kogo wybrać. Zadajemy im te same pytania i pokazujemy, czy polecają
              Twoją firmę, kogo zamiast niej i z jakich stron biorą informacje.
            </p>
            <form action={auditFormAction} className="lp-form" role="search">
              <Icon name="globe" size={20} />
              <input name="domain" type="text" required maxLength={300} placeholder="Adres strony, np. mojafirma.pl" autoComplete="url" aria-label="Adres strony firmy" />
              <button type="submit" className="btn lg">
                Sprawdź za darmo <Icon name="arrow" size={18} />
              </button>
            </form>
            <div className="lp-under">
              <a href="#asystenci" className="lp-engines-link">
                <EngineStack />
                <span>
                  <b>6 asystentów AI</b> w jednym raporcie
                </span>
                <Icon name="arrow" size={16} />
              </a>
              <ul className="lp-checks">
                <li><Icon name="check" size={15} strokeWidth={2.6} /> Bezpłatnie</li>
                <li><Icon name="check" size={15} strokeWidth={2.6} /> Bez rejestracji</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="wrap lp-product">
          <ProductPreview data={data} />
        </div>
      </section>

      <section className="lp-logos" id="asystenci">
        <div className="wrap">
          <p className="lp-logos-t">Sprawdzamy, co o Twojej branży mówią</p>
          <ul className="lp-logos-row">
            {ENGINE_LIST.map((e) => (
              <li key={e.key} className={e.soon ? "soon" : ""}>
                <span className="lp-logo-tile">
                  <EngineLogo engine={e.key} size={30} />
                </span>
                <span className="lp-logo-n">
                  <b>{e.name}</b>
                  <small>{e.soon ? "wkrótce" : e.maker}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {data ? (
        <section className="lp-stats">
          <div className="wrap">
            <div className="lp-stats-grid">
              <div>
                <b>{formatInt(data.stats.answers)}</b>
                <span>odpowiedzi AI zmierzonych</span>
              </div>
              <div>
                <b>{formatInt(data.stats.cities)}</b>
                <span>miast z pomiarem</span>
              </div>
              <div>
                <b>{formatInt(data.stats.companies)}</b>
                <span>firm wymienionych w odpowiedziach</span>
              </div>
              <div>
                <b>{formatInt(data.stats.platforms)}</b>
                <span>platform AI w pomiarach</span>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {live && live.total > 0 ? (
        <section className="section lp-live">
          <div className="wrap">
            <div className="lp-sec-head">
              <p className="hand lp-hand-top">
                liczymy tylko prawdziwe odpowiedzi
                <svg width="26" height="30" viewBox="0 0 26 30" fill="none" aria-hidden="true">
                  <path d="M4 2c4 7 8 14 9 25M13 27l-6-5M13 27l5-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </p>
              <h2>Prosto z naszej bazy pomiarów</h2>
              <p>Ostatnie {live.days} dni: ile odpowiedzi AI zapisaliśmy, od których asystentów i jak różnie traktują firmy.</p>
            </div>
            <div className="lp-live-grid">
              <div className="lp-card lp-card-wide">
                <div className="lp-card-h">
                  <div>
                    <h3>Odpowiedzi AI dzień po dniu</h3>
                    <p>{formatInt(live.total)} odpowiedzi w {live.days} dni, wszyscy asystenci razem</p>
                  </div>
                  <span className={`pv-chip${data?.demo ? " demo" : ""}`}>{data?.demo ? "dane przykładowe" : "na żywo"}</span>
                </div>
                <DailyBars id="live-bars" points={live.daily} label={`Odpowiedzi AI dzień po dniu, ostatnie ${live.days} dni`} />
              </div>
              <div className="lp-card">
                <div className="lp-card-h">
                  <div>
                    <h3>Kto odpowiada</h3>
                    <p>Udział asystentów w zebranych odpowiedziach</p>
                  </div>
                </div>
                <EngineDonut engines={live.engines} />
              </div>
              <div className="lp-card">
                <div className="lp-card-h">
                  <div>
                    <h3>Kto wymienia konkretne firmy</h3>
                    <p>Odsetek odpowiedzi z co najmniej jedną firmą z katalogu</p>
                  </div>
                </div>
                <EngineShareList engines={live.engines} />
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="section lp-glow-wrap">
        <div className="wrap">
          <div className="lp-glow">
            <div className="lp-glow-head">
              <LogoMark size={68} />
              <h2>Zapytaj jak klient</h2>
              <p>Sprawdzamy dokładnie to, o co pytają Twoi klienci. I zapisujemy każdą odpowiedź.</p>
            </div>
            <div className="lp-glow-main">
              <div className="lp-glow-text">
                <h3>AI poleca konkretne firmy. Czy Twoją?</h3>
                <p>Klient pyta asystenta o firmę w swoim mieście i dostaje krótką listę nazw. Jeśli Cię na niej nie ma, nawet nie wie, że istniejesz.</p>
              </div>
              <ChatMock />
            </div>
            <div className="lp-glow-cards">
              <div>
                <h3>Kogo AI poleca zamiast Ciebie</h3>
                <p>Lista firm, które asystenci wymieniają w Twoim mieście najczęściej, z liczbą odpowiedzi przy każdej.</p>
              </div>
              <div>
                <h3>Z jakich stron korzysta AI</h3>
                <p>Serwisy, katalogi i rankingi, które asystenci cytują. Tam warto być widocznym.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="jak">
        <div className="wrap">
          <div className="lp-sec-head">
            <span className="lp-eyebrow">Jak to działa</span>
            <h2>Od adresu strony do listy zadań w trzech krokach</h2>
          </div>
          <div className="lp-steps">
            {STEPS.map((s) => (
              <div key={s.n} className={`lp-step t-${s.tone}`}>
                <span className="lp-pill">
                  <Icon name="clock" size={14} /> KROK {s.n}
                </span>
                <div>
                  <h3>{s.t}</h3>
                  <p>{s.p}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section lp-pricing" id="cennik">
        <div className="wrap">
          <div className="lp-sec-head center">
            <span className="lp-eyebrow">Cennik</span>
            <h2>Zacznij za darmo, monitoruj, gdy będziesz gotowy</h2>
            <p>Ceny netto miesięcznie. Płatności jeszcze nie działają: pakiety płatne uruchomimy wkrótce.</p>
          </div>
          <div className="plans">
            {plans.map((p) => (
              <div key={p.id} className={`card plan${p.highlight ? " hl" : ""}`}>
                {p.highlight ? <span className="pill p-badge">Najczęściej wybierany</span> : null}
                <h3>{p.name}</h3>
                <div className="price">
                  {formatPlanPrice(p)} <small>/ mies. netto</small>
                </div>
                <ul>
                  {p.features.map((f) => (
                    <li key={f}>
                      <Icon name="check" size={15} strokeWidth={2.5} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                {p.priceGrosze === 0 ? (
                  <Link href="/audyt" className={`btn block${p.highlight ? "" : " ghost"}`}>Sprawdź darmowy audyt</Link>
                ) : (
                  <span className="btn ghost block" aria-disabled="true" role="button" tabIndex={-1}>Wkrótce</span>
                )}
              </div>
            ))}
          </div>
          <p className="note" style={{ textAlign: "center" }}>
            Chcesz wiedzieć, gdy pakiety ruszą? <Link href="#lista">Zapisz się na listę oczekujących</Link>.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="lp-partner">
            <div>
              <span className="lp-eyebrow light">Program partnerski</span>
              <h2>Polecaj i zarabiaj {ratePct}% dożywotnio</h2>
              <p>
                Wygeneruj własny link. Od każdej płatności poleconego klienta dostajesz {ratePct}% kwoty netto, tak długo, jak klient
                płaci. Dla agencji, freelancerów i każdego, kto zna firmy szukające klientów.
              </p>
              <p style={{ marginTop: 22 }}>
                <Link href="/partner" className="btn lg light">
                  Zobacz program partnerski <Icon name="arrow" size={18} />
                </Link>
              </p>
            </div>
            <div className="pb-nums">
              <div><b>{ratePct}%</b><span>od każdej płatności netto</span></div>
              <div><b>dożywotnio</b><span>klient przypisany na stałe</span></div>
              {terms ? <div><b>{terms.holdDays} dni</b><span>okres na zwroty przed wypłatą</span></div> : null}
              {terms ? <div><b>{terms.cookieDays} dni</b><span>tyle pamiętamy kliknięcie linku</span></div> : null}
            </div>
          </div>
        </div>
      </section>

      <section className="section lp-faq" id="faq">
        <div className="wrap">
          <div className="lp-sec-head center">
            <span className="lp-eyebrow">Pytania</span>
            <h2>Najczęstsze pytania</h2>
          </div>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="lista">
        <div className="wrap">
          <div className="cta-final">
            <div>
              <span className="lp-eyebrow">Pakiety płatne</span>
              <h2>Chcesz śledzić wynik co tydzień?</h2>
              <p className="muted">
                Darmowa analiza działa od razu, bez konta i bez maila: wystarczy wpisać adres strony na górze tej strony. Pakiety z
                cotygodniowym pomiarem i alertami ruszą wkrótce. Jeśli chcesz, zostaw adres, a wyślemy jedną wiadomość, gdy będą gotowe.
              </p>
            </div>
            <Card>
              <WaitlistForm from="/" button="Zapisz mnie na listę" />
            </Card>
          </div>
        </div>
      </section>
    </main>
  );
}
