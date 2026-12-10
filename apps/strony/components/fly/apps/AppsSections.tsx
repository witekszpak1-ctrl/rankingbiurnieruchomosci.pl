import { APP_BEFORE_AFTER, APP_IDEAS, APPS_CHAT_SUGG, APPS_CRM, APPS_CRM_SLIDES, APPS_MODULES, APPS_OFFER, APPS_OFFER_TABS, APPS_PROBLEMS, QUALIFY } from "@/lib/aplikacje";
import { APPS_CATALOG, APPS_STANDARD } from "@/lib/aplikacje-moduly";
import { APPS_PRICING_NEW, APPS_VS_NEW } from "@/lib/aplikacje-nowe";
import { Book, Camera, Chart, ChatIcon, Clock, Doc, Gauge, Globe, Inbox, Key, Layout, Pen, Phone, Ruler, Shield, Spark, Tag, Users } from "@/components/Icons";
import { AppsChat } from "@/components/landing/AppsChat";
import { QSelect } from "@/components/landing/QSelect";
import { ShotTabs } from "./ShotTabs";

/**
 * Sekcje nowej /aplikacje, których nie ma we wspólnym systemie flyilo. Same treści sekcji, bez nagłówków i ram:
 * stronę składa app/[lang]/aplikacje/page.tsx z komponentów components/fly.
 */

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

/** Realizacja systemu sprzedaży: zakładki z opisem i jasnymi zrzutami w czarnej ramce. */
export function CrmTabs() {
  return (
    <ShotTabs
      label="Widoki systemu sprzedaży"
      tag="dane przykładowe"
      tabs={APPS_CRM_SLIDES.map((s) => ({ key: s.key, title: s.title, text: s.text, points: s.points, src: `/landing/app-crm-${s.img}.webp`, alt: s.alt.replace(" w trybie ciemnym", ""), url: `${APPS_CRM.host}${s.url}` }))}
    />
  );
}

/** Generator ofert: zakładki ze zrzutami strony oferty. */
export function OfferTabs() {
  return (
    <ShotTabs
      label="Widoki generatora ofert"
      tag="dane przykładowe"
      tabs={APPS_OFFER_TABS.map((t) => ({ key: t.key, title: t.title, note: t.text, src: `/landing/app-${t.img}.webp`, alt: t.alt, url: `${APPS_OFFER.host}${t.url}` }))}
    />
  );
}

/** Sześć problemów i rozmowa z asystentem (na ciemnym tle). */
export function Help({ ask, btn }: { ask: string; btn: string }) {
  return (
    <div className="fl-ap-help">
      <ol className="fl-ap-probs">
        {APPS_PROBLEMS.map((p) => (
          <li key={p.problem} className="fl-ap-prob">
            <b>{p.problem}</b>
            <span>{p.solution}</span>
            <em>{p.gain}</em>
          </li>
        ))}
      </ol>
      <AppsChat suggestions={APPS_CHAT_SUGG} k="fl-ap" btn={btn} ask={ask} />
    </div>
  );
}

/** Kafle z przykładami aplikacji: co to jest, jak było i jak jest teraz. */
export function Ideas() {
  return (
    <div className="fl-ap-ideas">
      {APP_IDEAS.map((i) => {
        const ba = APP_BEFORE_AFTER[i.key];
        return (
          <article className="fl-card fl-card--hover fl-ap-idea" key={i.key}>
            <span className="fl-ap-ic" aria-hidden="true">
              {IDEA_ICON[i.key]}
            </span>
            <h3 className="fl-h3">{i.title}</h3>
            <p>{i.text}</p>
            {ba && (
              <dl>
                <div>
                  <dt>Zamiast</dt>
                  <dd>{ba.before}</dd>
                </div>
                <div>
                  <dt>Teraz</dt>
                  <dd>{ba.after}</dd>
                </div>
              </dl>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function Modules() {
  return (
    <div className="fl-ap-mods">
      {APPS_MODULES.map((m) => (
        <article className="fl-ap-mod" key={m.title}>
          <h3 className="fl-h3">{m.title}</h3>
          <ul>
            {m.items.map((it) => (
              <li key={it}>{it}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

export function Versus() {
  return (
    <>
      <div className="fl-ap-vs">
        {[APPS_VS_NEW.before, APPS_VS_NEW.after].map((side, i) => (
          <article className={`fl-ap-side${i === 1 ? " fl-ap-side--us" : ""}`} key={side.title}>
            <span className="fl-ap-side-name">{side.title}</span>
            <b className="fl-ap-side-price">{side.price}</b>
            <ul>
              {side.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p className="fl-ap-why">{APPS_VS_NEW.why}</p>
    </>
  );
}

/** Linie pod kartami cennika: 12 opłat, wycena indywidualna, brak przedpłat. */
export function PayLines() {
  return (
    <div className="fl-ap-pay">
      <p>
        <b>{APPS_PRICING_NEW.installments}</b>
      </p>
      <p>{APPS_PRICING_NEW.above}</p>
      <p>{APPS_PRICING_NEW.note}</p>
    </div>
  );
}

/** Pytania kwalifikacyjne do formularza zapytania (wybór z listy). */
export function QualifyFields({ btn }: { btn: string }) {
  return (
    <div className="fl-ap-qgrid">
      {QUALIFY.map((q) => (
        <QSelect q={q} key={q.name} k="fl-ap" btn={btn} />
      ))}
    </div>
  );
}

/** Pasek z zachętą do opisania własnego pomysłu. */
export function MoreIdeas({ ask, btn, title, text, cta }: { ask: string; btn: string; title: string; text: string; cta: string }) {
  return (
    <div className="fl-ap-more">
      <span>
        <b>{title}</b>
        <small>{text}</small>
      </span>
      <a className={btn} href={ask}>
        {cta}
      </a>
    </div>
  );
}

const STD_ICON: Record<string, React.ReactNode> = {
  dashboard: <Gauge />,
  ai: <Spark />,
  crm: <Users />,
  www: <Globe />,
  oferty: <Tag />,
  blog: <Pen />,
  statystyki: <Chart />,
  uzytkownicy: <Shield />,
  powiadomienia: <Clock />,
  mobilny: <Phone />,
};

/** Dziesięć rzeczy, które ma każda aplikacja niezależnie od pakietu. */
export function Standard() {
  return (
    <>
      <div className="fl-ap-std-head">
        <h3 className="fl-h3">{APPS_STANDARD.title}</h3>
        <p>{APPS_STANDARD.text}</p>
      </div>
      <div className="fl-ap-std">
        {APPS_STANDARD.items.map((it) => (
          <article className="fl-card fl-card--hover fl-ap-std-item" key={it.key}>
            <span className="fl-ap-ic" aria-hidden="true">
              {STD_ICON[it.key]}
            </span>
            <b>{it.title}</b>
            <span>{it.text}</span>
          </article>
        ))}
      </div>
    </>
  );
}

/** Katalog dodatkowych modułów: pięć grup, każda jako tabela "moduł - co robi" (na ciemnym tle). */
export function Catalog() {
  return (
    <div className="fl-ap-cat">
      {APPS_CATALOG.groups.map((g) => (
        <div className="fl-ap-cat-group" key={g.title}>
          <table>
            <caption>{g.title}</caption>
            <thead>
              <tr>
                <th scope="col">{APPS_CATALOG.cols.name}</th>
                <th scope="col">{APPS_CATALOG.cols.what}</th>
              </tr>
            </thead>
            <tbody>
              {g.items.map(([name, what]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
