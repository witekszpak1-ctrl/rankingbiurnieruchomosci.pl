import { APPS_CRM, APPS_FAQ, APPS_OFFER, APPS_PRICES } from "@/lib/aplikacje";
import { dict } from "@/lib/i18n";
import { COMMON_FAQ, REALIZATIONS } from "@/lib/landing";
import { APPS_AMOUNTS, APPS_MONTHS, OFFER, appsMonthly, fill, zl } from "@/lib/oferta";
import { ROUTES, href, type Lang } from "@/lib/trasy";
import { Arrow, Check } from "../Icons";
import { AskForm, type AskState } from "./AskForm";
import { OldAnchors } from "./FlyClient";
import { Cta, FlyShell } from "./FlyShell";
import { Faq, Marked, SecHead, Shot, Stats, Steps } from "./Parts";

/** Pytania na stronie głównej: wybrane z APPS_FAQ i COMMON_FAQ po treści pytania, odpowiedzi bez zmian. */
const FAQ_PICK = ["Czy naprawdę nic nie płacę z góry?", "A jeśli aplikacja mi się nie spodoba?", "Muszę przygotować specyfikację?", "Ile to kosztuje?", "Ile kosztuje strona?", "Ile to trwa?"];

function Img({ src, alt, width = 1280, height = 800 }: { src: string; alt: string; width?: number; height?: number }) {
  return <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />;
}

/** Strona główna: obietnica, trzy produkty, dowód i jedno działanie (opis potrzeby). */
export function HomePage({ lang, state }: { lang: Lang; state: AskState }) {
  const all = dict(lang);
  const t = all.home;
  const c = all.common;
  const home = href(lang, "home");
  const [a, , d] = APPS_AMOUNTS;
  const faqAll = [...APPS_FAQ, ...COMMON_FAQ];
  const faq = FAQ_PICK.map((q) => faqAll.find((f) => f.q === q)).filter((f): f is { q: string; a: string } => Boolean(f));

  const products = [
    { key: "apps", ...t.products.apps, img: "/landing/app-crm-pulpit-1280.webp", price: `${t.products.from} ${zl(OFFER.appsFrom, lang)}`, to: href(lang, "aplikacje"), tag: c.tags.sample, w: 1280, h: 800 },
    { key: "s3d", ...t.products.s3d, img: "/landing/s3d/demo-lody-1280.webp", price: t.products.askPrice, to: href(lang, "strony-3d"), tag: c.tags.demo, w: 1280, h: 720 },
    { key: "sites", ...t.products.sites, text: fill(t.products.sites.text, { ready: OFFER.siteReady }), img: "/landing/strona-demo-1280.webp", price: `${t.products.from} ${zl(OFFER.siteFrom, lang)}`, to: href(lang, "strony"), tag: c.tags.demo, w: 1280, h: 800 },
  ];

  const work = [
    { name: t.work.crm.name, text: t.work.crm.text, img: "/landing/app-crm-leady-1280.webp", kind: t.work.kinds.app, tag: c.tags.sample, alt: APPS_CRM.chip, url: null as string | null, host: null as string | null, w: 1280, h: 800 },
    { name: t.work.offer.name, text: t.work.offer.text, img: "/landing/app-oferta-start-1280.webp", kind: t.work.kinds.app, tag: c.tags.sample, alt: APPS_OFFER.chip, url: null, host: null, w: 1280, h: 800 },
    ...REALIZATIONS.map((r) => ({ name: r.name, text: r.text, img: r.img.replace(/\.webp$/, "-1280.webp"), kind: t.work.kinds.site, tag: null as string | null, alt: `${r.name}: ${r.text}`, url: r.url, host: r.host, w: 1280, h: 800 })),
    { name: t.work.s3d.name, text: t.work.s3d.text, img: "/landing/s3d/demo-lody-1280.webp", kind: t.work.kinds.s3d, tag: c.tags.demo, alt: t.products.s3d.alt, url: null, host: null, w: 1280, h: 720 },
  ];

  return (
    <FlyShell lang={lang} route="home" tone="lime">
      {ROUTES.strony[lang] !== null && <OldAnchors to={href(lang, "strony")} />}
      <section className="fl-hero fl-sec--lime fl-gridbg">
        <div className="fl-wrap fl-hero-in">
          <div className="fl-hero-copy">
            <span className="fl-eyebrow fl-eyebrow--pill">{t.hero.eyebrow}</span>
            <h1 className="fl-h1">
              <Marked text={t.hero.title} />
            </h1>
            <p className="fl-lead">{t.hero.lead}</p>
            <div className="fl-hero-btns">
              <Cta lang={lang} className="fl-btn--lg" />
              <a className="fl-btn fl-btn--lg fl-btn--ghost" href="#realizacje">
                {t.hero.second}
              </a>
            </div>
            <ul className="fl-checks">
              {t.hero.checks.map((x) => (
                <li key={x}>
                  <Check />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <Shot lang={lang} src="/landing/app-crm-leady-dark.webp" alt={t.hero.shotAlt} host={t.hero.shotHost} pay priority />
        </div>
      </section>

      <Stats items={t.stats.map((x) => ({ ...x, value: fill(x.value, { from: a / 1000, to: d / 1000 }) }))} />

      <section className="fl-sec" id="cennik" aria-labelledby="cennik-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.pricing.eyebrow} title={t.pricing.title} text={fill(t.pricing.text, { a: zl(a, lang), c: zl(d, lang) })} id="cennik-h" />
          <div className="fl-grid-3">
            {APPS_PRICES.map((p, i) => (
              <article className={`fl-price${i === 1 ? " fl-price--hot" : ""}`} key={p.title}>
                <h3 className="fl-price-name">{p.title}</h3>
                <b className="fl-price-amount">{zl(APPS_AMOUNTS[i], lang)}</b>
                <span className="fl-price-alt">{fill(t.pricing.monthly, { n: APPS_MONTHS, m: zl(appsMonthly(APPS_AMOUNTS[i]), lang) })}</span>
                <p>{p.text}</p>
                <a className={i === 1 ? "fl-btn fl-btn--lime" : "fl-link"} href="#zapytaj" aria-label={`${p.title}: ${c.cta}`}>
                  {c.cta}
                  <Arrow />
                </a>
              </article>
            ))}
          </div>
          <p className="fl-price-note">{fill(t.pricing.above, { c: zl(d, lang), n: APPS_MONTHS })}</p>
          <div className="fl-rows fl-rows--after">
            <div className="fl-row">
              <h3 className="fl-h3">{t.products.s3d.name}</h3>
              <p className="fl-row-price">{t.products.askPrice}</p>
              <a className="fl-link" href={href(lang, "strony-3d")} aria-label={`${t.products.s3d.name}: ${t.pricing.details}`}>
                {t.pricing.details}
                <Arrow />
              </a>
            </div>
            <div className="fl-row">
              <h3 className="fl-h3">{t.products.sites.name}</h3>
              <p className="fl-row-price">
                {fill(t.pricing.site, { price: zl(OFFER.site.price, lang), n: OFFER.siteMonths, monthly: zl(OFFER.site.monthly, lang) })}
                <small>{fill(t.pricing.sitePro, { price: zl(OFFER.sitePro.price, lang), n: OFFER.siteMonths, monthly: zl(OFFER.sitePro.monthly, lang) })}</small>
              </p>
              <a className="fl-link" href={href(lang, "strony")} aria-label={`${t.products.sites.name}: ${t.pricing.details}`}>
                {t.pricing.details}
                <Arrow />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="fl-answer">
        <div className="fl-wrap">
          <p>{fill(t.answer, { apps: zl(OFFER.appsFrom, lang), site: zl(OFFER.siteFrom, lang) })}</p>
        </div>
      </section>

      <section className="fl-sec" id="produkty" aria-labelledby="produkty-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.products.eyebrow} title={t.products.title} id="produkty-h" />
          <div className="fl-grid-3">
            {products.map((p) => (
              <article key={p.key} className="fl-card fl-card--hover">
                <div className="fl-card-img">
                  <Img src={p.img} alt={p.alt} width={p.w} height={p.h} />
                </div>
                <span className="fl-tag">{p.tag}</span>
                <h3 className="fl-h3">{p.name}</h3>
                <p>{p.text}</p>
                <div className="fl-card-foot">
                  <span className="fl-price-from">{p.price}</span>
                  <a className="fl-link fl-card-link" href={p.to} aria-label={`${p.name}: ${t.products.more}`}>
                    {t.products.more}
                    <Arrow />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="fl-sec fl-sec--soft" id="realizacje" aria-labelledby="realizacje-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.work.eyebrow} title={t.work.title} text={t.work.text} id="realizacje-h" />
          <div className="fl-grid-3">
            {work.map((w) => (
              <article key={w.name} className="fl-card fl-card--white fl-card--hover">
                <div className="fl-card-img">
                  <Img src={w.img} alt={w.alt} width={w.w} height={w.h} />
                </div>
                <div className="fl-tags">
                  <span className="fl-tag fl-tag--dark">{w.kind}</span>
                  {w.tag && <span className="fl-tag">{w.tag}</span>}
                </div>
                <h3 className="fl-h3">{w.name}</h3>
                <p>{w.text}</p>
                {w.url && (
                  <div className="fl-card-foot">
                    <a className="fl-link fl-card-link" href={w.url} target="_blank" rel="noopener" aria-label={`${t.work.visit}: ${w.host}`}>
                      {w.host}
                      <Arrow />
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="fl-sec fl-sec--dark fl-gridbg" id="kroki" aria-labelledby="kroki-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.steps.eyebrow} title={t.steps.title} id="kroki-h" />
          <Steps items={t.steps.items} />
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
              {t.hero.checks.map((x) => (
                <li key={x}>
                  <Check />
                  {x}
                </li>
              ))}
            </ul>
            <div className="fl-card fl-card--dark fl-ask-chat">
              <h3 className="fl-h3">{t.ask.chatTitle}</h3>
              <p>{t.ask.chatText}</p>
              <a className="fl-link" href={href(lang, "aplikacje", "rozmowa")}>
                {t.ask.chatBtn}
                <Arrow />
              </a>
            </div>
          </div>
          <AskForm lang={lang} back={home} state={state} />
        </div>
      </section>

      <section className="fl-sec fl-sec--soft" id="pytania" aria-labelledby="pytania-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.faq.eyebrow} title={t.faq.title} id="pytania-h" />
          <Faq items={faq} />
        </div>
      </section>
    </FlyShell>
  );
}
