/**
 * Układ zwykłych podstron portali 2-8 (ranking, miasta, metodologia, dla firm, kontakt, regulamin...). Treść podstrony to
 * nagłówek i kolejne części zaczynające się od h2; każdy portal składa je inaczej. Wygląd: app/portale/<portal>.css (.sub-*).
 */
import { Children, cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";

import { Photo } from "./Photo";
import { THEME } from "./uklad";

type El = ReactElement<{ children?: ReactNode; id?: string; className?: string }>;
type Part = { id: string; title: string; heading: El; body: ReactNode[] };

const text = (n: ReactNode): string =>
  typeof n === "string" || typeof n === "number" ? String(n) : Array.isArray(n) ? n.map(text).join("") : isValidElement(n) ? text((n as El).props.children) : "";

/** Rozwija fragmenty, sekcje i artykuł, żeby nagłówki h2 były na jednym poziomie. */
function flat(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((c) => {
    if (!isValidElement(c)) return [c];
    const el = c as El;
    return el.type === Fragment || el.type === "section" || el.type === "article" ? flat(el.props.children) : [c];
  });
}

function split(children: ReactNode): { intro: ReactNode[]; parts: Part[] } {
  const intro: ReactNode[] = [];
  const parts: Part[] = [];
  for (const node of flat(children)) {
    if (isValidElement(node) && node.type === "h2") {
      const el = node as El;
      const id = el.props.id ?? `czesc-${parts.length + 1}`;
      parts.push({ id, title: text(el.props.children), heading: cloneElement(el, { id }), body: [] });
    } else if (parts.length > 0) parts[parts.length - 1].body.push(node);
    else intro.push(node);
  }
  return { intro, parts };
}

const keyed = (nodes: ReactNode[]) => nodes.map((n, i) => <Fragment key={i}>{n}</Fragment>);

function Toc({ parts }: { parts: Part[] }) {
  if (parts.length < 3 || parts.length > 24) return null;
  return (
    <nav className="sub-toc" aria-label="Na tej stronie">
      <ul>
        {parts.map((p) => (
          <li key={p.id}>
            <a href={`#${p.id}`}>{p.title}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const Picture = ({ n }: { n: 1 | 2 | 3 }) => (
  <div className="sub-photo">
    <Photo n={n} sizes="(max-width: 900px) 100vw, 40vw" />
  </div>
);

export function SubPage({ children }: { children: ReactNode }) {
  const { intro, parts } = split(children);
  const head = keyed(intro);
  const toc = <Toc parts={parts} />;
  const sections = parts.map((p) => (
    <section key={p.id} className="sub-part">
      {p.heading}
      <div className="sub-c">{keyed(p.body)}</div>
    </section>
  ));
  // Regulamin i polityka mają własne numery punktów i długie części: bez drugiej numeracji i bez dwóch kolumn.
  const numbered = parts.length > 0 && parts.every((p) => /^\d/.test(p.title));
  const body = sections.length > 0 ? <div className={numbered ? "sub-body sub-legal" : "sub-body"}>{sections}</div> : null;

  switch (THEME) {
    case "oze":
      return (
        <div className="sub">
          <div className="sub-open">
            <header className="sub-head">{head}</header>
            <Picture n={2} />
          </div>
          {body}
        </div>
      );
    case "remonty":
      return (
        <div className="sub wrap">
          <header className="sub-head">{head}</header>
          {body}
        </div>
      );
    case "budowlane":
      return (
        <div className="sub">
          <header className="sub-head">
            <Picture n={2} />
            <div className="wrap">{head}</div>
          </header>
          {toc}
          {body}
        </div>
      );
    case "warsztaty":
      return (
        <div className="sub wrap">
          <div className="sub-main">
            <header className="sub-head">{head}</header>
            {body}
          </div>
          {toc}
        </div>
      );
    case "przeprowadzki":
      return (
        <div className="sub wrap">
          <header className="sub-head">{head}</header>
          {toc}
          {sections.length > 0 && <div className="sub-body sub-line">{sections}</div>}
        </div>
      );
    case "weterynarze":
      return (
        <div className="sub wrap">
          <aside className="sub-side">
            <header className="sub-head">{head}</header>
            <Picture n={2} />
          </aside>
          {body}
        </div>
      );
    case "estetyka":
      return (
        <div className="sub wrap">
          <header className="sub-head">{head}</header>
          <div className="sub-cols">
            {body}
            <aside className="sub-side">
              <Picture n={3} />
              {toc}
            </aside>
          </div>
        </div>
      );
    default:
      return (
        <div className="sub wrap">
          <header className="sub-head">{head}</header>
          <div className="sub-cols">
            {toc}
            {body}
          </div>
        </div>
      );
  }
}
