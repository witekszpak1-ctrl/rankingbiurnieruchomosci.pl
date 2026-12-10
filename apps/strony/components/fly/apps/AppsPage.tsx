import { APPS_FAQ, APPS_OFFER, APPS_PROBLEMS_HEAD } from "@/lib/aplikacje";
import { APPS_CATALOG, APPS_CONFIG, APPS_SLOGAN, type PackageKey } from "@/lib/aplikacje-moduly";
import { APPS_ANSWER, APPS_HERO_NEW, APPS_PRICING_NEW, APPS_STATS, APPS_STEPS_NEW } from "@/lib/aplikacje-nowe";
import { allProblems } from "@/lib/aplikacje-wiedza";
import { dict } from "@/lib/i18n";
import { APPS_MONTHS, appsMonthly, fill, zl } from "@/lib/oferta";
import { OPERATOR } from "@/lib/operator";
import { APPS_PACKAGES, APPS_PACKAGES_TEXT, APPS_TOP_AMOUNT } from "@/lib/pakiety";
import { href, type Lang } from "@/lib/trasy";
import { Arrow, Check } from "@/components/Icons";
import type { AskState } from "../AskForm";
import { Cta, FlyShell } from "../FlyShell";
import { Faq, Marked, SecHead, Shot, Stats, Steps } from "../Parts";
import { Catalog, CrmTabs, Help, Ideas, MoreIdeas, OfferTabs, Standard, Versus } from "./AppsSections";
import { Configurator, type ConfigPackage } from "./Configurator";
import "../fly-apps.css";

/**
 * Podstrona aplikacji (/pl/aplikacje) w nowym wyglądzie. Kolejność: pierwszy ekran ze zrzutem, pasek liczb, realizacja
 * systemu sprzedaży, problemy i rozmowa, przykłady, generator ofert, standard każdej aplikacji, katalog modułów, porównanie, kroki, cennik 4 pakietów, pytania, konfigurator.
 */
export function AppsPage({ lang, state }: { lang: Lang; state: AskState }) {
  const all = dict(lang);
  const t = all.apps;
  const c = all.common;
  const h = APPS_HERO_NEW;
  const back = href(lang, "aplikacje");
  const p = APPS_PACKAGES_TEXT;
  /** Cena i linia pod ceną dla pakietu: kwota i 12 rat albo "Powyżej ..." i wycena indywidualna. */
  const priced = APPS_PACKAGES.map((x) => ({
    ...x,
    price: x.amount === null ? `${p.above} ${zl(APPS_TOP_AMOUNT, lang)}` : zl(x.amount, lang),
    alt: x.amount === null ? p.custom : fill(p.monthly, { n: APPS_MONTHS, m: zl(appsMonthly(x.amount), lang) }),
  }));
  const packages = Object.fromEntries(priced.map((x) => [x.key, { name: x.name, price: x.price, alt: x.alt }])) as Record<PackageKey, ConfigPackage>;
  const [noteStart, noteEnd = ""] = c.form.note.split("{operator}");

  return (
    <FlyShell lang={lang} tone="lime" active="aplikacje" route="aplikacje">
      <section className="fl-hero fl-sec--lime fl-gridbg" id="start">
        <div className="fl-wrap fl-hero-in">
          <div className="fl-hero-copy">
            <span className="fl-eyebrow fl-eyebrow--pill">{h.label}</span>
            <h1 className="fl-h1">
              <Marked text={h.h1} />
            </h1>
            <p className="fl-ap-hero-sub">{h.sub}</p>
            <p className="fl-lead">{h.lead}</p>
            <div className="fl-hero-btns">
              <Cta lang={lang} className="fl-btn--lg" />
              <a className="fl-btn fl-btn--lg fl-btn--ghost" href="#co-robimy">
                {t.hero.second}
              </a>
            </div>
            <ul className="fl-checks">
              {h.checks.map((x) => (
                <li key={x}>
                  <Check />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <Shot lang={lang} src={h.shot.src} alt={h.shot.alt} host={h.shot.host} tag={c.tags.sample} pay priority />
        </div>
      </section>

      <Stats items={APPS_STATS} />

      <section className="fl-answer">
        <div className="fl-wrap">
          <p>{APPS_ANSWER}</p>
        </div>
      </section>

      <section className="fl-sec" id="crm" aria-labelledby="crm-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.crm.eyebrow} title={t.crm.title} text={t.crm.text} id="crm-h" />
          <CrmTabs />
        </div>
      </section>

      <section className="fl-sec fl-sec--dark fl-gridbg" id="rozmowa" aria-labelledby="rozmowa-h">
        <span id="pomoc" />
        <div className="fl-wrap">
          <SecHead eyebrow={APPS_PROBLEMS_HEAD.eyebrow} title={APPS_PROBLEMS_HEAD.title} text={APPS_PROBLEMS_HEAD.text} id="rozmowa-h" />
          <Help ask="#zapytaj" btn="fl-btn" />
          <div className="fl-ap-center">
            <a className="fl-btn fl-btn--ghost" href={href(lang, "problemy")}>
              {fill(t.help.more, { n: allProblems().length })}
              <Arrow />
            </a>
          </div>
        </div>
      </section>

      <section className="fl-sec" id="co-robimy" aria-labelledby="co-robimy-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.ideas.eyebrow} title={t.ideas.title} text={t.ideas.text} id="co-robimy-h" />
          <Ideas />
          <MoreIdeas ask="#zapytaj" btn="fl-btn" title={t.ideas.moreTitle} text={t.ideas.moreText} cta={c.cta} />
        </div>
      </section>

      <section className="fl-sec fl-sec--soft" id="oferty" aria-labelledby="oferty-h">
        <div className="fl-wrap">
          <SecHead eyebrow={APPS_OFFER.eyebrow} title={APPS_OFFER.title} text={APPS_OFFER.text} id="oferty-h" center />
          <OfferTabs />
        </div>
      </section>

      <section className="fl-sec" id="standard" aria-labelledby="standard-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.standard.eyebrow} title={APPS_SLOGAN.title} text={APPS_SLOGAN.text} id="standard-h" />
          <Standard />
        </div>
      </section>

      <section className="fl-sec fl-sec--dark fl-gridbg" id="funkcje" aria-labelledby="funkcje-h">
        <div className="fl-wrap">
          <SecHead eyebrow={APPS_CATALOG.eyebrow} title={APPS_CATALOG.title} text={APPS_CATALOG.text} id="funkcje-h" />
          <Catalog />
          <div className="fl-ap-center">
            <a className="fl-btn fl-btn--lime" href="#zapytaj">
              {APPS_CONFIG.title}
              <Arrow />
            </a>
          </div>
        </div>
      </section>

      <section className="fl-sec" id="dlaczego" aria-labelledby="dlaczego-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.vs.eyebrow} title={t.vs.title} id="dlaczego-h" />
          <Versus />
        </div>
      </section>

      <section className="fl-sec fl-sec--dark fl-gridbg" id="jak" aria-labelledby="jak-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.steps.eyebrow} title={t.steps.title} text={t.steps.text} id="jak-h" />
          <Steps items={APPS_STEPS_NEW.map((s) => ({ title: s.title, text: s.text }))} />
        </div>
      </section>

      <section className="fl-sec" id="cena" aria-labelledby="cena-h">
        <div className="fl-wrap">
          <SecHead eyebrow={APPS_PRICING_NEW.eyebrow} title={APPS_PRICING_NEW.title} text={APPS_PRICING_NEW.text} id="cena-h" />
          <div className="fl-grid-4 fl-packs">
            {priced.map((x) => (
              <article className={`fl-price${x.hot ? " fl-price--hot" : ""}`} key={x.key}>
                <h3 className="fl-price-name">{x.name}</h3>
                <b className={`fl-price-amount${x.amount === null ? " fl-price-amount--above" : ""}`}>{x.price}</b>
                <span className="fl-price-alt">{x.alt}</span>
                <p>{x.lead}</p>
                <ul className="fl-price-list">
                  {x.points.map((pt) => (
                    <li key={pt}>
                      <Check />
                      {pt}
                    </li>
                  ))}
                </ul>
                <p className="fl-price-who">{x.forWho}</p>
                <a className={x.hot ? "fl-btn fl-btn--lime" : "fl-link"} href="#zapytaj" aria-label={`${x.name}: ${x.cta === "talk" ? p.talk : c.cta}`}>
                  {x.cta === "talk" ? p.talk : c.cta}
                  <Arrow />
                </a>
              </article>
            ))}
          </div>
          <p className="fl-price-note">
            <b>{p.promise}</b>
          </p>
        </div>
      </section>

      <section className="fl-sec fl-sec--soft" id="faq" aria-labelledby="faq-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.faq.eyebrow} title={t.faq.title} id="faq-h" />
          <Faq items={APPS_FAQ} />
        </div>
      </section>

      <section className="fl-sec fl-sec--lime fl-gridbg" id="zapytaj" aria-labelledby="zapytaj-h">
        <div className="fl-wrap">
          <div className="fl-head-sec fl-ap-cfg-head">
            <span className="fl-eyebrow">{APPS_CONFIG.eyebrow}</span>
            <h2 className="fl-h2" id="zapytaj-h">
              {APPS_CONFIG.title}
            </h2>
            <p className="fl-lead">{APPS_CONFIG.text}</p>
          </div>
          {state.status === "ok" ? (
            <div className="fl-form fl-form-done" role="status">
              <Check />
              <h3 className="fl-h3">{c.form.doneTitle}</h3>
              <p>{c.form.doneText}</p>
              <a className="fl-btn fl-btn--ghost" href={`${back}#zapytaj`}>
                {c.form.again}
              </a>
            </div>
          ) : (
            <Configurator
              lang={lang}
              back={back}
              status={state.status}
              packages={packages}
              form={{ name: c.form.name, company: c.form.company, email: c.form.email, phone: c.form.phone, phonePlaceholder: c.form.phonePlaceholder, optional: c.form.optional, trap: c.form.trap, limit: c.form.limit, noteStart: `${noteStart}${OPERATOR.name}`, noteEnd, privacy: c.form.privacy }}
            />
          )}
        </div>
      </section>
    </FlyShell>
  );
}
