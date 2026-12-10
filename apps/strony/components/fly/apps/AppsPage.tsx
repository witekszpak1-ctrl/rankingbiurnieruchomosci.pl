import { APPS_FAQ, APPS_OFFER, APPS_PROBLEMS_HEAD } from "@/lib/aplikacje";
import { APPS_ANSWER, APPS_HERO_NEW, APPS_PRICE_CARDS, APPS_PRICING_NEW, APPS_STATS, APPS_STEPS_NEW } from "@/lib/aplikacje-nowe";
import { allProblems } from "@/lib/aplikacje-wiedza";
import { dict } from "@/lib/i18n";
import { fill } from "@/lib/oferta";
import { href, type Lang } from "@/lib/trasy";
import { Arrow, Check } from "@/components/Icons";
import { ChatCarry } from "@/components/landing/AppsChat";
import { AskForm, type AskState } from "../AskForm";
import { Cta, FlyShell } from "../FlyShell";
import { Faq, Marked, SecHead, Shot, Stats, Steps } from "../Parts";
import { CrmTabs, Help, Ideas, Modules, MoreIdeas, OfferTabs, PayLines, QualifyFields, Versus } from "./AppsSections";
import "../fly-apps.css";

/**
 * Podstrona aplikacji (/pl/aplikacje) w nowym wyglądzie. Kolejność: pierwszy ekran ze zrzutem, pasek liczb, realizacja
 * systemu sprzedaży, problemy i rozmowa, przykłady, generator ofert, moduły, porównanie, kroki, cennik, pytania, formularz.
 */
export function AppsPage({ lang, state }: { lang: Lang; state: AskState }) {
  const all = dict(lang);
  const t = all.apps;
  const c = all.common;
  const h = APPS_HERO_NEW;
  const back = href(lang, "aplikacje");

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

      <section className="fl-sec fl-sec--dark fl-gridbg" id="funkcje" aria-labelledby="funkcje-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.modules.eyebrow} title={t.modules.title} text={t.modules.text} id="funkcje-h" />
          <Modules />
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
          <div className="fl-grid-3">
            {APPS_PRICE_CARDS.map((p, i) => (
              <article className={`fl-price${i === 1 ? " fl-price--hot" : ""}`} key={p.title}>
                <h3 className="fl-price-name">{p.title}</h3>
                <b className="fl-price-amount">{p.price}</b>
                <p>{p.text}</p>
                <a className={i === 1 ? "fl-btn fl-btn--lime" : "fl-link"} href="#zapytaj">
                  {c.cta}
                  <Arrow />
                </a>
              </article>
            ))}
          </div>
          <PayLines />
        </div>
      </section>

      <section className="fl-sec fl-sec--soft" id="faq" aria-labelledby="faq-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.faq.eyebrow} title={t.faq.title} id="faq-h" />
          <Faq items={APPS_FAQ} />
        </div>
      </section>

      <section className="fl-sec fl-sec--lime fl-gridbg" id="zapytaj" aria-labelledby="zapytaj-h">
        <div className="fl-wrap fl-ask">
          <div className="fl-ask-copy">
            <span className="fl-eyebrow">{t.ask.eyebrow}</span>
            <h2 className="fl-h2" id="zapytaj-h">
              {t.ask.title}
            </h2>
            <p className="fl-lead">{t.ask.text}</p>
            <ul className="fl-checks">
              {h.checks.map((x) => (
                <li key={x}>
                  <Check />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <AskForm lang={lang} product="aplikacja" back={back} state={state}>
            <div className="fl-form-full">
              <QualifyFields btn="fl-btn fl-btn--sm" />
            </div>
            <ChatCarry className="fl-form-full fl-form-note" />
          </AskForm>
        </div>
      </section>
    </FlyShell>
  );
}
