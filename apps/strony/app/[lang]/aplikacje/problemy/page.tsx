import type { Metadata } from "next";
import { Arrow, Plus } from "@/components/Icons";
import { Cta, FlyShell, Marked, SecHead } from "@/components/fly";
import { AppsChat } from "@/components/landing/AppsChat";
import { Md } from "@/components/landing/Md";
import { APPS_CHAT_SUGG } from "@/lib/aplikacje";
import { wiedza, type Problem } from "@/lib/aplikacje-wiedza";
import { dict } from "@/lib/i18n";
import { alternates, href, pageLang } from "@/lib/jezyki";
import { BRAND } from "@/lib/landing";
import { OFFER, fill, zl } from "@/lib/oferta";
import "@/components/fly/fly-apps.css";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await pageLang(params);
  const t = dict(lang).problems.meta;
  return { title: `${t.title} | ${BRAND.name}`, description: t.description, alternates: alternates(lang, "problemy") };
}

const tidy = (s: string) => s.replace(/Parafraza:\s*/g, "Typowe zdanie: ").replace(/\(parafraza\)/gi, "");

function ProblemCard({ p, labels, ask, to }: { p: Problem; labels: Record<string, string>; ask: string; to: string }) {
  const sol = p.fields.find((f) => f.label === "Rozwiązanie")?.text ?? "";
  return (
    <details className="fl-ap-wz-card" id={p.code.toLowerCase()}>
      <summary>
        <span className="fl-ap-wz-code">{p.code}</span>
        <span className="fl-ap-wz-sum">
          <b>{p.title}</b>
          {sol && (
            <small>
              <Md text={sol.split(/(?<=\.)\s/)[0]} />
            </small>
          )}
        </span>
        <span className="fl-ap-wz-plus" aria-hidden="true">
          <Plus />
        </span>
      </summary>
      <dl className="fl-ap-wz-fields">
        {p.fields.map((f) => (
          <div key={f.label} className={`fl-ap-wz-f${f.label === "Rozwiązanie" ? " fl-ap-wz-f--sol" : f.label === "Oszczędność" ? " fl-ap-wz-f--win" : ""}`}>
            <dt>{labels[f.label] ?? f.label}</dt>
            <dd>
              <Md text={tidy(f.text)} />
            </dd>
          </div>
        ))}
      </dl>
      <a className="fl-ap-wz-ask" href={to}>
        {ask}
        <Arrow />
      </a>
    </details>
  );
}

/** Baza problemów firm w nowym wyglądzie: /pl/aplikacje/problemy. Treść z content/aplikacje-wiedza.md, bez zmian. */
export default async function Problemy({ params }: Props) {
  const lang = await pageLang(params);
  const t = dict(lang).problems;
  const w = wiedza();
  const count = w.groups.reduce((n, g) => n + g.items.length, 0);
  const ask = href(lang, "aplikacje", "zapytaj");
  const name = (title: string) => (title.startsWith("Problemy ogólne") ? t.list.everyone : title);

  return (
    <FlyShell lang={lang} tone="lime" active="aplikacje" route="problemy" cta={ask}>
      <section className="fl-hero fl-sec--lime fl-gridbg">
        <div className="fl-wrap">
          <div className="fl-hero-copy">
            <span className="fl-eyebrow fl-eyebrow--pill">{t.hero.eyebrow}</span>
            <h1 className="fl-h1">
              <Marked text={t.hero.title} />
            </h1>
            <p className="fl-lead">{fill(t.hero.lead, { n: count })}</p>
            <div className="fl-hero-btns">
              <Cta lang={lang} to={ask} className="fl-btn--lg" />
              <a className="fl-btn fl-btn--lg fl-btn--ghost" href="#czat">
                {t.hero.second}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="fl-answer">
        <div className="fl-wrap">
          <p>{fill(t.answer, { apps: zl(OFFER.appsFrom, lang) })}</p>
        </div>
      </section>

      {w.top.length > 0 && (
        <section className="fl-sec fl-sec--dark fl-gridbg fl-ap-wz-top" aria-labelledby="liczby-h" style={{ marginTop: 64 }}>
          <div className="fl-wrap">
            <SecHead eyebrow={t.top.eyebrow} title={t.top.title} id="liczby-h" />
            <ol>
              {w.top.map((x) => (
                <li key={x}>
                  <Md text={x} />
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="fl-sec" aria-labelledby="lista-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.list.eyebrow} title={t.list.title} id="lista-h" />
          <nav className="fl-ap-wz-chips" aria-label={t.list.groups}>
            {w.groups.map((g) => (
              <a key={g.slug} href={`#${g.slug}`}>
                {name(g.title)} <small>{g.items.length}</small>
              </a>
            ))}
          </nav>
          {w.groups.map((g) => (
            <div key={g.slug} className="fl-ap-wz-group" id={g.slug}>
              <h3 className="fl-h3">{name(g.title)}</h3>
              {g.intro && (
                <p className="fl-ap-wz-intro">
                  <Md text={g.intro} />
                </p>
              )}
              <div className="fl-ap-wz-cards">
                {g.items.map((p) => (
                  <ProblemCard key={p.code} p={p} labels={t.labels} ask={t.ask} to={ask} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="fl-sec fl-sec--soft" id="czat" aria-labelledby="czat-h">
        <div className="fl-wrap">
          <SecHead eyebrow={t.chat.eyebrow} title={t.chat.title} text={t.chat.text} id="czat-h" />
          <div className="fl-ap-wz-chat">
            <AppsChat suggestions={APPS_CHAT_SUGG} k="fl-ap" btn="fl-btn" ask={ask} />
          </div>
        </div>
      </section>
    </FlyShell>
  );
}
