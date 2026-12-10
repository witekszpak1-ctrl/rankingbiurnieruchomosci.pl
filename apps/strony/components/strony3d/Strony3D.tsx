import { AskForm, Cta, FlyShell, SecHead, Stats, Steps, type AskState } from "@/components/fly";
import { dict } from "@/lib/i18n";
import { fill, zl } from "@/lib/oferta";
import { S3D_FROM } from "@/lib/strony3d";
import { href, type Lang } from "@/lib/trasy";
import { Arrow, Check } from "../Icons";
import { Scena } from "./Scena";
import "./strony3d.css";

/** Podstrona stron 3D: sama jest stroną 3D (scena przewijana na limonkowym tle), niżej zwykła strona z jednym działaniem. */
export function Strony3D({ lang, state }: { lang: Lang; state: AskState }) {
  const t = dict(lang).s3d;
  const c = dict(lang).common;
  const from = { from: zl(S3D_FROM, lang) };
  return (
    <FlyShell lang={lang} active="strony-3d" route="strony-3d">
      <Scena t={t.scene} hint={t.hero.hint}>
        <span className="s3d-eyebrow">{t.hero.eyebrow}</span>
        <h1 className="s3d-h1">
          {t.hero.title[0]}
          <span className="s3d-mark">{t.hero.title[1]}</span>
          {t.hero.title[2]}
        </h1>
        <p className="s3d-lead">{t.hero.lead}</p>
        <div className="s3d-cta">
          <Cta lang={lang} className="fl-btn--lg" />
          <a className="fl-btn fl-btn--lg fl-btn--ghost" href="#dema">
            {t.hero.demos}
          </a>
        </div>
        <ul className="s3d-checks">
          {t.hero.checks.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Scena>

      <Stats items={t.stats.map((x) => ({ ...x, value: fill(x.value, from) }))} />

      <section className="fl-sec" aria-labelledby="czym-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.what.eyebrow} title={t.what.title} id="czym-h" />
          <div className="s3d-promise">
            {t.what.text.map((p) => (
              <p className="fl-lead" key={p}>
                {fill(p, from)}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="fl-sec fl-sec--soft" id="dema" aria-labelledby="dema-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.demos.eyebrow} title={t.demos.title} text={t.demos.text} id="dema-h" />
          <div className="fl-grid-2">
            {t.demos.items.map((d) => (
              <article key={d.key} className="fl-card fl-card--white fl-card--hover">
                <div className="fl-card-img">
                  <img src={d.img} alt={d.alt} width={1280} height={720} loading="lazy" decoding="async" />
                </div>
                <div className="fl-tags">
                  <span className="fl-tag">{t.demos.tag}</span>
                </div>
                <h3 className="fl-h3">{d.name}</h3>
                <p>{d.text}</p>
                <div className="fl-card-foot">
                  <a className="fl-link fl-card-link" href={d.href} target="_blank" rel="noopener" aria-label={`${t.demos.open}: ${d.name}`}>
                    {t.demos.open}
                    <Arrow />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="fl-sec fl-sec--dark fl-gridbg" id="jak" aria-labelledby="jak-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.steps.eyebrow} title={t.steps.title} id="jak-h" />
          <Steps items={t.steps.items} />
        </div>
      </section>

      <section className="fl-sec" id="cena" aria-labelledby="cena-h">
        <div className="fl-wrap">
          <div className="fl-card fl-card--dark s3d-price">
            <span className="fl-eyebrow">{t.price.eyebrow}</span>
            <h2 className="fl-h2" id="cena-h">
              {fill(t.price.title, from)}
            </h2>
            <p className="fl-lead">{t.price.text}</p>
            <p className="s3d-price-promise">{t.price.promise}</p>
            <div>
              <Cta lang={lang} className="fl-btn--lg" lime />
            </div>
          </div>
        </div>
      </section>

      <section className="fl-sec fl-sec--lime fl-gridbg" id="zapytaj" aria-labelledby="zapytaj-h">
        <div className="fl-wrap fl-ask">
          <div className="fl-ask-copy">
            <span className="fl-eyebrow">{c.cta}</span>
            <h2 className="fl-h2" id="zapytaj-h">
              {t.form.title}
            </h2>
            <p className="fl-lead">{t.form.text}</p>
            <ul className="fl-checks">
              {t.hero.checks.map((x) => (
                <li key={x}>
                  <Check />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <AskForm lang={lang} product="strona-3d" back={href(lang, "strony-3d")} state={state} />
        </div>
      </section>
    </FlyShell>
  );
}
