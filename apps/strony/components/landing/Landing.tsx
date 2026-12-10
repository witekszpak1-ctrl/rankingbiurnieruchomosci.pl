import { CITIES, PHRASE_GROUPS, phrasesFor } from "@/lib/branze/nieruchomosci";
import { Logo } from "../Logo";
import { factsFor } from "@/lib/fakty";
import { AI_READY, BRAND, COMMON_FAQ, GENERAL, INDUSTRIES, PLANS, PRICE_FROM, RATY, READY_IN, REALIZATIONS, SITE_SHOTS, type Industry } from "@/lib/landing";
import type { Look, Site } from "@/lib/types";
import { Arrow, Book, ChatIcon, Check, Doc, Eye, Gauge, Globe, Inbox, Key, Layout, Pen, Phone, Plus, Spark, Tag, Users } from "../Icons";
import { Emph } from "../site/Emph";
import { ProductTabs, type ProductTab } from "./ProductTabs";
import { SitePreview } from "./SitePreview";
import "./landing.css";

export type LandingState = { status: string | null; form: string | null };

function UrlForm({ id, back, branza, state, button, dark }: { id: string; back: string; branza: string; state: LandingState; button: string; dark?: boolean }) {
  const mine = state.form === id;
  return (
    <div className={`lp-url-wrap${dark ? " lp-url-dark" : ""}`}>
      {mine && state.status === "ok" && (
        <div className="ok" role="status">
          Zapisaliśmy adres strony. Automatyczna analiza jest jeszcze w budowie, w tej wersji zobacz przykładowe strony poniżej.
        </div>
      )}
      {mine && state.status === "blad" && (
        <div className="err" role="alert">
          Wpisz adres strony, np. twojafirma.pl.
        </div>
      )}
      {mine && state.status === "limit" && (
        <div className="err" role="alert">
          Wysłano już kilka adresów. Spróbuj za kilka minut.
        </div>
      )}
      <form className="lp-url" action="/api/zgloszenie" method="post">
        <input type="hidden" name="back" value={back} />
        <input type="hidden" name="branza" value={branza} />
        <input type="hidden" name="form" value={id} />
        <Globe />
        <label className="sr-only" htmlFor={`url-${id}`}>
          Adres Twojej strony
        </label>
        <input id={`url-${id}`} name="url" type="text" inputMode="url" autoComplete="url" placeholder="twojafirma.pl" required maxLength={200} />
        <button type="submit" className="lp-btn">
          {button}
          <Arrow />
        </button>
      </form>
      <ul className="lp-checks">
        <li>
          <Check /> Bez opłat i bez zobowiązań
        </li>
        <li>
          <Check /> Raport od razu na ekranie
        </li>
        <li>
          <Check /> Nowa strona {READY_IN}
        </li>
      </ul>
    </div>
  );
}

export function Head({ eyebrow, title, text, center, light }: { eyebrow: string; title: string; text?: string; center?: boolean; light?: boolean }) {
  return (
    <div className={`lp-head${center ? " lp-center" : ""}${light ? " lp-light" : ""}`}>
      <span className="lp-eyebrow">{eyebrow}</span>
      <h2>
        <Emph text={title} />
      </h2>
      {text && <p>{text}</p>}
    </div>
  );
}

const CHECKS = [
  { icon: <Gauge />, title: "Szybkość", text: "Wynik Google PageSpeed na telefonie i komputerze" },
  { icon: <Layout />, title: "Telefon", text: "Czy strona jest wygodna na małym ekranie" },
  { icon: <Tag />, title: "SEO", text: "Tytuły, nagłówki, opisy i frazy" },
  { icon: <Eye />, title: "Widoczność w AI", text: "Czy ChatGPT i Gemini polecą Twoją firmę" },
  { icon: <Phone />, title: "Kontakt", text: "Czy klient od razu wie, jak zadzwonić" },
];

/** Kafelki na orbicie: pierścień 1 (zewnętrzny) i 2 (wewnętrzny), kąt startowy w stopniach. */
const ORBIT = [
  { icon: <Gauge />, label: "Szybkość", ring: 1, a: 0 },
  { icon: <Tag />, label: "SEO", ring: 1, a: 120 },
  { icon: <Eye />, label: "AI", ring: 1, a: 240 },
  { icon: <Phone />, label: "Kontakt", ring: 2, a: 60 },
  { icon: <Layout />, label: "Telefon", ring: 2, a: 240 },
];

/** Narzędzia panelu pokazane w sekcji "Co dostajesz" (liczba w pasku z liczbami). */
const PANEL_TOOLS = ["Leady i CRM", "Wiadomości i poczta", "Czat AI na stronie", "Baza wiedzy", "Blog na start", "Frazy dla miasta", "Asystent w panelu", "Piksele i konta"];

const STEPS = [
  { tint: "t-blue", icon: <Globe />, title: "Wpisz adres strony", text: "Wystarczy adres. Nie potrzebujesz konta ani karty." },
  { tint: "t-sun", icon: <Gauge />, title: "Zobacz raport", text: "Szybkość, SEO, widoczność w AI i to, czy strona zbiera zgłoszenia." },
  { tint: "t-lilac", icon: <Layout />, title: "Odbierz nową stronę", text: `Podajesz imię, e-mail i telefon, a ${READY_IN} dostajesz link do podglądu z panelem.` },
  { tint: "t-mint", icon: <Check />, title: "Zdecyduj", text: "Zamawiasz poprawki, kupujesz stronę albo rezygnujesz. Bez zobowiązań." },
];

const LOOK_LABEL: Record<Look, string> = { elegancki: "Styl elegancki", nowoczesny: "Styl nowoczesny", butikowy: "Styl butikowy" };

/** Zrzut strony w ramce okna przeglądarki, ładowany dopiero przy przewinięciu. */
export function ShotFrame({ src, alt, url }: { src: string; alt: string; url: string }) {
  return (
    <div className="sp">
      <div className="sp-win lp-shot">
        <div className="sp-bar">
          <span className="sp-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="sp-url">{url}</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          srcSet={`${src.replace(".webp", "-1280.webp")} 1280w, ${src} 2560w`}
          sizes="(max-width: 760px) 92vw, (max-width: 1080px) 46vw, 380px"
          alt={alt}
          width={2560}
          height={1600}
          loading="lazy"
          decoding="async"
        />
      </div>
    </div>
  );
}

/** Wspólne menu strony głównej i podstron (np. /aplikacje). Linki z "/" działają z każdej podstrony. */
/** Nagłówek starego wyglądu. base = adres strony z darmową analizą (dawna strona główna), do której prowadzą kotwice menu. */
export function SiteHeader({ active, base = "/pl/strony" }: { active?: "aplikacje"; base?: string }) {
  return (
    <header className="lp-h">
      <div className="lp-wrap lp-h-in">
        <a className="lp-logo" href="/" aria-label={`${BRAND.name}, strona główna`}>
          <Logo height={30} />
        </a>
        <nav className="lp-nav" aria-label="Menu">
          <a href={`${base}#jak`}>Jak to działa</a>
          <a href={`${base}#co-dostajesz`}>Co dostajesz</a>
          <a href={`${base}#przyklady`}>Przykłady</a>
          <a href={`${base}#cena`}>Cena</a>
          <a href={`${base}#faq`}>Pytania</a>
          <a href="/aplikacje" aria-current={active === "aplikacje" ? "page" : undefined}>
            Aplikacje na zamówienie
          </a>
        </nav>
        <a className="lp-h-login" href="/logowanie">
          Zaloguj się
        </a>
        <a className="lp-btn lp-btn-sm" href={`${base}#start`}>
          Sprawdź stronę
          <Arrow />
        </a>
      </div>
    </header>
  );
}

export function Landing({ industry, examples, state, back }: { industry: Industry | null; examples: Site[]; state: LandingState; back: string }) {
  const branza = industry?.slug ?? "ogolny";
  const faq = [...(industry?.faq ?? []), ...COMMON_FAQ];
  const h1 = industry?.h1 ?? GENERAL.h1;
  const chat = industry?.chat ?? GENERAL.chat;
  const sampleCity = CITIES.find((c) => c.name === "Kraków") ?? CITIES[0];
  const totalPhrases = PHRASE_GROUPS.reduce((n, g) => n + g.templates.length, 0);
  const heroSite = examples[0];
  const siteUrl = `${heroSite?.slug ?? "twojafirma"}.twojadomena.pl`;
  const panelChip = "Zrzut z panelu. Swój panel otworzysz, gdy Twoja strona będzie gotowa.";
  const shot = (name: string, alt: string, path: string) => ({ src: `/landing/${name}.webp`, alt, url: siteUrl + path, width: 2560, height: 1600 });
  const tabs: ProductTab[] = [
    { key: "strona", icon: <Layout />, title: "Strona", text: "gotowa w 3 godziny", chip: "Przykładowa strona biura nieruchomości", shot: shot("strona-demo", "Przykładowa strona biura nieruchomości z formularzem wyceny", "") },
    { key: "panel", icon: <Gauge />, title: "Panel", text: "wszystko w jednym miejscu", chip: panelChip, shot: shot("panel-pulpit", "Pulpit panelu: ostatnie zgłoszenia i asystent AI", "/panel") },
    { key: "leady", icon: <Users />, title: "Leady i CRM", text: "każde zgłoszenie", chip: panelChip, shot: shot("panel-leady", "Leady i CRM: zgłoszenia z formularzy z etapem rozmowy i notatką", "/panel/leady") },
    { key: "asystent", icon: <Spark />, title: "Asystent AI", text: "zna Twoją stronę", chip: panelChip, shot: shot("panel-asystent", "Asystent AI w panelu odpowiada na podstawie treści strony", "/panel/asystent") },
    { key: "frazy", icon: <Tag />, title: "Frazy", text: "co wpisują klienci", chip: panelChip, shot: shot("panel-frazy", "Frazy: co klienci wpisują w Google i czy jest to już na stronie", "/panel/frazy") },
  ];

  return (
    <div className="lp">
      <SiteHeader base={back} />

      <main>
        <section className="lp-hero" id="start">
          <div className="lp-hero-bg" />
          <div className="lp-wrap lp-hero-in">
            <div className="lp-hero-copy">
              <a className="lp-announce" href="#przyklady">
                <span className="lp-new">Nowość</span>
                <span>{industry ? `Przykładowe strony ${industry.forWhom}` : `Nowa strona z panelem ${READY_IN}`}</span>
                <Arrow />
              </a>
              <h1 className={`lp-h1${h1.join("").length > 30 ? " lp-h1-long" : ""}`}>
                {h1.map((line) => (
                  <span key={line}>
                    <Emph text={line} />
                  </span>
                ))}
                {!industry && <span className="lp-h1-sub">{GENERAL.h1Sub}</span>}
              </h1>
              <p className="lp-lead">
                {industry?.heroLead ?? GENERAL.lead}
              </p>
              <UrlForm id="hero" back={back} branza={branza} state={state} button="Sprawdź za darmo" />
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
                  <b>{BRAND.mark}</b>
                  <small>nowa strona</small>
                </span>
              </span>
            </div>
          </div>

          {heroSite && (
            <div className="lp-wrap lp-product">
              <ProductTabs
                tabs={tabs}
                floats={
                  <>
                  <div className="lp-float lp-float-1">
                    <span className="lp-float-ic">
                      <Users />
                    </span>
                    <span>
                      <b>Zgłoszenie z formularza</b>
                      <small>trafia od razu do panelu</small>
                    </span>
                  </div>
                  <div className="lp-float lp-float-2">
                    <span className="lp-float-ic lp-float-ai">
                      <Spark />
                    </span>
                    <span>
                      <b>Czat AI odpowiada klientom</b>
                      <small>na podstawie treści strony</small>
                    </span>
                  </div>
                  </>
                }
              />
            </div>
          )}
        </section>

        <section className="lp-tiles-sec">
          <div className="lp-wrap">
            <p className="lp-tiles-t">W darmowej analizie sprawdzamy</p>
            <ul className="lp-tiles">
              {CHECKS.map((c) => (
                <li key={c.title}>
                  <span className="lp-tile-ic">{c.icon}</span>
                  <b>{c.title}</b>
                  <small>{c.text}</small>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-stats">
          <div className="lp-wrap">
            <div className="lp-stats-grid">
              <div>
                <b>0 zł</b>
                <span>za analizę i podgląd nowej strony</span>
              </div>
              <div>
                <b>3 h</b>
                <span>najdłużej czekasz na podgląd nowej strony</span>
              </div>
              <div>
                <b>{PANEL_TOOLS.length}</b>
                <span>narzędzi w panelu do obsługi klientów</span>
              </div>
              <div>
                <b>{PRICE_FROM.toLocaleString("pl-PL")} zł</b>
                <span>jednorazowo albo {RATY} × {PLANS[0].monthly} zł na raty, strona na własność</span>
              </div>
            </div>
          </div>
        </section>

        {industry && (
          <section className="lp-sec">
            <div className="lp-wrap">
              <Head eyebrow={industry.name} title="Dlaczego AI *pomija Twoje biuro*" text="Sprzedający coraz częściej pytają czat AI, komu powierzyć mieszkanie. Oto co zmieniamy, żeby padła Twoja nazwa." />
              <div className="lp-grid2">
                {industry.pains.map((p, i) => (
                  <article className={`lp-card lp-pain t-${["blue", "sun", "lilac", "mint"][i % 4]}`} key={p.title}>
                    <span className="lp-pill">Problem {i + 1}</span>
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="lp-sec" id="ai">
          <div className="lp-wrap">
            <Head eyebrow="Strona przyjazna AI" title="Co ma strona, *którą AI może polecić*" text="ChatGPT, Gemini i Google AI polecają firmy, o których łatwo się czegoś dowiedzieć. Każda nasza strona ma to od pierwszego dnia." />
            <ul className="lp-ai-list">
              {AI_READY.map((item) => (
                <li key={item.title}>
                  <Check />
                  <div>
                    <b>{item.title}</b>
                    <span>{item.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-sec" id="jak">
          <div className="lp-wrap">
            <Head eyebrow="Jak to działa" title="Od adresu strony *do nowej strony*" text="Cztery kroki. Płacisz dopiero wtedy, gdy strona Ci się podoba." />
            <ol className="lp-steps">
              {STEPS.map((s, i) => (
                <li className={`lp-step ${s.tint}`} key={s.title}>
                  <div className="lp-step-top">
                    <span className="lp-pill">KROK {i + 1}</span>
                    <span className="lp-step-ic">{s.icon}</span>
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

        <section className="lp-sec" id="co-dostajesz">
          <div className="lp-wrap">
            <Head
              eyebrow="Co dostajesz"
              title="Strona, która zbiera zgłoszenia. *Panel, w którym je obsłużysz.*"
              text="Wszystko w jednym miejscu, bez wtyczek i bez osobnych abonamentów."
              center
            />
            <div className="lp-bento">
              <article className="lp-b lp-b-ai">
                <div className="lp-b-copy">
                  <span className="lp-b-kicker">
                    <Spark /> Czat AI na stronie
                  </span>
                  <h3>Odpowiada klientom, kiedy Ty jesteś na spotkaniu</h3>
                  <p>Zna treść Twojej strony i pliki z bazy wiedzy. Gdy czegoś nie wie, mówi to wprost i proponuje kontakt z firmą. Każda rozmowa trafia do panelu.</p>
                </div>
                <div className="lp-b-chat" aria-label="Przykład rozmowy z czatem na stronie">
                  <div className="lp-b-chat-head">
                    <span className="lp-b-chat-dot" />
                    <b>Czat na stronie</b>
                    <small>przykład rozmowy</small>
                  </div>
                  <p className="lp-b-msg lp-b-msg-q">{chat.q}</p>
                  <div className="lp-b-ans">
                    <span className="lp-b-typing" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <p className="lp-b-msg lp-b-msg-a">{chat.a}</p>
                  </div>
                  <div className="lp-b-toast">
                    <Check /> Rozmowa zapisana w panelu
                  </div>
                </div>
              </article>

              <article className="lp-b lp-b-leads">
                <span className="lp-b-ic">
                  <Users />
                </span>
                <h3>Leady i CRM</h3>
                <p>Każde zgłoszenie z formularza od razu w panelu. Ustawiasz etap rozmowy i dopisujesz notatkę.</p>
                <ul className="lp-b-feed" aria-label="Przykładowe zgłoszenia">
                  <li style={{ "--tc": "37 99 235" } as React.CSSProperties}>
                    <span>AN</span>
                    <div>
                      <b>Anna N.</b>
                      <small>Formularz w nagłówku</small>
                    </div>
                    <em>Nowy</em>
                  </li>
                  <li style={{ "--tc": "245 158 11" } as React.CSSProperties}>
                    <span>TW</span>
                    <div>
                      <b>Tomasz W.</b>
                      <small>Formularz kontaktowy</small>
                    </div>
                    <em>W kontakcie</em>
                  </li>
                  <li style={{ "--tc": "16 185 129" } as React.CSSProperties}>
                    <span>PK</span>
                    <div>
                      <b>Piotr K.</b>
                      <small>Telefon ze strony</small>
                    </div>
                    <em>Umowa</em>
                  </li>
                </ul>
              </article>

              <article className="lp-b lp-b-site">
                <span className="lp-b-ic">
                  <Layout />
                </span>
                <h3>Strona, która sprzedaje</h3>
                <ul className="lp-b-checks">
                  <li>
                    <Check /> Twoje treści, zdjęcia i kolory, ułożone od nowa
                  </li>
                  <li>
                    <Check /> Formularz na górze, telefon i WhatsApp zawsze pod ręką
                  </li>
                  <li>
                    <Check /> Szybka na telefonie, przygotowana pod Google i AI
                  </li>
                  <li>
                    <Check /> Każda wygląda inaczej, nie z jednego szablonu
                  </li>
                </ul>
              </article>

              <article className="lp-b lp-b-seo">
                <span className="lp-b-ic">
                  <Tag />
                </span>
                <h3>Blog i frazy dla miasta</h3>
                <p>Widzisz, co wpisują klienci w Google, i czy masz to już na stronie. Na start dostajesz artykuły dla swojej branży.</p>
                <ul className="lp-b-phr" aria-label="Przykładowe frazy">
                  {(industry?.slug === "biura-nieruchomosci" ? phrasesFor(sampleCity)[0]?.phrases.slice(0, 3) : ["usługi w Twoim mieście", "cennik usług", "opinie o firmie"])?.map((ph, i) => (
                    <li key={ph}>
                      <span>{ph}</span>
                      <em className={i === 1 ? "on" : ""}>{i === 1 ? "na stronie" : "do dodania"}</em>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="lp-b lp-b-know">
                <span className="lp-b-ic">
                  <Book />
                </span>
                <h3>Baza wiedzy i asystent</h3>
                <p>Wgraj cennik albo regulamin, a czat zacznie z nich korzystać. Asystent w panelu pomoże odpisać klientowi.</p>
                <div className="lp-b-files" aria-hidden="true">
                  <span>
                    <Doc /> cennik.pdf
                  </span>
                  <span>
                    <Doc /> regulamin.pdf
                  </span>
                  <span>
                    <Plus /> dodaj plik
                  </span>
                </div>
              </article>

              <article className="lp-b lp-b-row lp-b-mail">
                <span className="lp-b-ic">
                  <Inbox />
                </span>
                <div>
                  <h3>Wiadomości i poczta</h3>
                  <p>Formularze, czat i e-mail w jednej skrzynce.</p>
                </div>
              </article>
              <article className="lp-b lp-b-row lp-b-team">
                <span className="lp-b-ic">
                  <Key />
                </span>
                <div>
                  <h3>Pracownicy i piksele</h3>
                  <p>Konta dla zespołu, piksel Meta i Google Analytics.</p>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="lp-sec lp-sec-tint" id="przyklady">
          <div className="lp-wrap">
            <Head
              eyebrow="Przykłady"
              title="Nasze realizacje i *przykładowe strony*"
              text="Najpierw strony, które zrobiliśmy i które działają. Niżej strony zmyślonych firm: Twoja powstanie z treści Twojej obecnej strony, w Twoich kolorach."
            />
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
                        Zobacz stronę <Arrow />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
              {examples.map((s) => (
                <article className="lp-card lp-ex-card" key={s.slug}>
                  <a className="lp-ex-shot" href={`/s/${s.slug}`} aria-label={`Przykładowa strona ${s.company.name}`}>
                    {SITE_SHOTS.has(s.slug) ? <ShotFrame src={`/landing/strona-${s.slug}.webp`} alt={`Przykładowa strona ${s.company.name}`} url={`${s.slug}.twojadomena.pl`} /> : <SitePreview site={s} />}
                  </a>
                  <div className="lp-ex-body">
                    <div>
                      <span className="lp-ex-tag">Przykład</span>
                      <h3>{s.company.name}</h3>
                      <p>
                        {s.company.city} · {LOOK_LABEL[s.theme.look]}
                      </p>
                    </div>
                    <div className="lp-ex-links">
                      <a className="lp-btn lp-btn-sm lp-btn-ghost" href={`/s/${s.slug}`}>
                        Zobacz stronę
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {industry?.slug === "biura-nieruchomosci" && (
          <section className="lp-sec">
            <div className="lp-wrap lp-phr">
              <Head
                eyebrow="Frazy"
                title="Ułożona pod to, co *wpisują klienci*"
                text={`W panelu masz listę ${totalPhrases} fraz i pytań dla każdego z ${CITIES.length} miast. Przy każdej widać, czy jest już na stronie i gdzie ją dodać.`}
              />
              <div className="lp-card lp-phr-card">
                <div className="lp-card-h">
                  <h3>Frazy: {sampleCity.name}</h3>
                  <span className="lp-chip">fragment listy</span>
                </div>
                <ol className="lp-phr-list">
                  {phrasesFor(sampleCity)
                    .slice(0, 3)
                    .flatMap((g) => g.phrases.slice(0, 2).map((p) => ({ p, g: g.group.name })))
                    .map((r, i) => (
                      <li key={r.p}>
                        <span className="lp-phr-n">{i + 1}</span>
                        <b>{r.p}</b>
                        <small>{r.g}</small>
                      </li>
                    ))}
                </ol>
              </div>
            </div>
          </section>
        )}

        {!industry && (
          <section className="lp-sec">
            <div className="lp-wrap">
              <Head eyebrow="Branże" title="Wybierz *swoją branżę*" text="Każda branża ma własne przykłady stron, artykuły na start i frazy." />
              <div className="lp-grid2">
                {INDUSTRIES.map((i) => (
                  <a className="lp-card lp-ind" href={`/dla/${i.slug}`} key={i.slug}>
                    <h3>{i.name}</h3>
                    <p>{i.heroTitle}</p>
                    <span className="lp-more">
                      Zobacz przykłady stron <Arrow />
                    </span>
                  </a>
                ))}
                <div className="lp-card lp-ind lp-ind-soon">
                  <h3>Inna branża</h3>
                  <p>Twoją stronę też sprawdzimy. Gotowe artykuły i frazy dla kolejnych branż dodajemy stopniowo.</p>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="lp-sec" id="liczby">
          <div className="lp-wrap">
            <Head
              eyebrow="Liczby z badań"
              title="Dlaczego dobra strona *przynosi klientów*"
              text="Wybraliśmy tylko badania, które sprawdziliśmy u źródła. Przy każdej liczbie jest źródło i rok, a przy danych spoza Polski kraj."
            />
            <ul className="lp-facts">
              {factsFor(industry?.slug).map((f, i) => (
                <li key={f.id} className={i === 0 ? "lp-fact lp-fact-main" : "lp-fact"} style={{ "--tc": f.color } as React.CSSProperties}>
                  <b>{f.value}</b>
                  <p>{f.text}</p>
                  <a href={f.href} target="_blank" rel="noopener nofollow">
                    {f.source}
                    {f.region && <span>{f.region}</span>}
                    <i aria-hidden="true">↗</i>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-sec lp-pricing" id="cena">
          <div className="lp-wrap">
            <Head
              eyebrow="Cena"
              title="Płacisz dopiero, *gdy strona Ci się podoba*"
              text="Analiza i podgląd nowej strony są bezpłatne. Jeśli strona Ci odpowiada, wybierasz pakiet i kupujesz ją na własność: jednorazowo albo na raty."
              center
            />
            <div className="lp-bill" role="radiogroup" aria-label="Sposób płatności">
              <input className="sr-only" type="radio" name="lp-bill" id="lp-bill-once" defaultChecked />
              <label htmlFor="lp-bill-once">Kup jednorazowo</label>
              <input className="sr-only" type="radio" name="lp-bill" id="lp-bill-sub" />
              <label htmlFor="lp-bill-sub">
                Kup na raty <small>{RATY} rat</small>
              </label>
            </div>
            <div className="lp-plans">
              {PLANS.map((p, i) => (
                <div className={`lp-plan${i === 1 ? " lp-plan-pro" : ""}`} key={p.id}>
                  <div className="lp-plan-top">
                    <h3>{p.name}</h3>
                    {i === 0 && <span className="lp-plan-badge">Polecany na start</span>}
                  </div>
                  <p className="lp-plan-lead">{p.lead}</p>
                  <div className="lp-plan-cost lp-p-once">
                    <div className="lp-plan-price">
                      <b>{p.price.toLocaleString("pl-PL")} zł</b>
                      <span>jednorazowo</span>
                    </div>
                    <small>
                      bez dodatkowych opłat miesięcznych, albo {RATY} × {p.monthly.toLocaleString("pl-PL")} zł na raty
                    </small>
                  </div>
                  <div className="lp-plan-cost lp-p-sub">
                    <div className="lp-plan-price">
                      <b>
                        {RATY} × {p.monthly.toLocaleString("pl-PL")} zł
                      </b>
                      <span>na raty</span>
                    </div>
                    <small>
                      razem {(p.monthly * RATY).toLocaleString("pl-PL")} zł, po {RATY} miesiącach koniec płatności, albo {p.price.toLocaleString("pl-PL")} zł jednorazowo
                    </small>
                  </div>
                  <ul className="lp-list">
                    {p.features.map((f) => (
                      <li key={f}>
                        <Check /> {f}
                      </li>
                    ))}
                  </ul>
                  <a className={`lp-btn lp-btn-lg${i === 1 ? " lp-btn-ghost" : ""}`} href="#start">
                    Zacznij od darmowej analizy
                    <Arrow />
                  </a>
                </div>
              ))}
            </div>
            <p className="lp-plan-note">
              Analiza i podgląd: 0 zł, bez karty i bez zobowiązań. W obu wariantach kupujesz stronę na własność - to nie wynajem ani abonament. Ceny brutto.
            </p>
          </div>
        </section>

        <section className="lp-sec" id="faq">
          <div className="lp-wrap lp-faq-in">
            <Head eyebrow="Pytania" title="Najczęstsze *pytania*" text="Nie ma tu Twojego pytania? Wpisz adres strony, a odpowiemy razem z raportem." />
            <div className="lp-faq">
              {faq.map((q) => (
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

        <section className="lp-sec lp-final-sec">
          <div className="lp-wrap">
            <div className="lp-final">
              <Head eyebrow="Za darmo, w kilka sekund" title="Sprawdź *swoją stronę*" text={`Wpisz adres, a zobaczysz, co poprawić. Nową stronę przygotujemy ${READY_IN}.`} light center />
              <UrlForm id="final" back={back} branza={branza} state={state} button="Sprawdź za darmo" dark />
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
            <p>Darmowa analiza strony i nowa strona z panelem do obsługi klientów. Wersja robocza serwisu.</p>
          </div>
          <div>
            <h3>Branże</h3>
            <ul>
              {INDUSTRIES.map((i) => (
                <li key={i.slug}>
                  <a href={`/dla/${i.slug}`}>{i.name}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Na stronie</h3>
            <ul>
              <li>
                <a href="/aplikacje">Aplikacje na zamówienie</a>
              </li>
              <li>
                <a href="#jak">Jak to działa</a>
              </li>
              <li>
                <a href="#przyklady">Przykłady</a>
              </li>
              <li>
                <a href="#cena">Cena</a>
              </li>
              <li>
                <a href="/logowanie">Logowanie do panelu</a>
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
        <a className="lp-btn" href="#start">
          Sprawdź swoją stronę za darmo
          <Arrow />
        </a>
      </div>
    </div>
  );
}
