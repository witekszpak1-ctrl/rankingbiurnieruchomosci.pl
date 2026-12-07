import type { ReactNode } from "react";
import { APP_BEFORE_AFTER, APP_IDEAS } from "@/lib/aplikacje";

const FEATURED = ["asystent", "crm", "oferty", "raporty"];

/** Mini podgląd działania aplikacji, rysowany w CSS (bez zrzutów). */
function Mock({ k }: { k: string }) {
  if (k === "asystent")
    return (
      <div className="ix-mock ix-chat" aria-hidden="true">
        <span className="me">Ile kosztuje wycena mieszkania?</span>
        <span className="ai">Wycena kosztuje 300 zł, termin mamy w czwartek. Zarezerwować?</span>
        <span className="me">Tak, poproszę</span>
        <span className="ai typing">
          <i />
          <i />
          <i />
        </span>
      </div>
    );
  if (k === "crm")
    return (
      <div className="ix-mock ix-kanban" aria-hidden="true">
        {[
          ["Nowe", 3],
          ["Rozmowa", 2],
          ["Oferta", 2],
          ["Umowa", 1],
        ].map(([t, n]) => (
          <div key={t as string}>
            <b>{t}</b>
            {Array.from({ length: n as number }, (_, i) => (
              <span key={i} style={{ animationDelay: `${i * 0.4 + (t === "Oferta" ? 1 : 0)}s` }} />
            ))}
          </div>
        ))}
      </div>
    );
  if (k === "oferty")
    return (
      <div className="ix-mock ix-doc" aria-hidden="true">
        <div className="pdf">
          <b>OFERTA</b>
          <span />
          <span />
          <span className="s" />
          <em>24 900 zł</em>
        </div>
      </div>
    );
  return (
    <div className="ix-mock ix-bars" aria-hidden="true">
      {[40, 65, 50, 82, 70, 95].map((h, i) => (
        <span key={i} style={{ height: `${h}%`, animationDelay: `${i * 0.08}s` }} />
      ))}
    </div>
  );
}

/** Wersja A: bento z podglądem działania 4 głównych aplikacji i paskiem pozostałych. */
export function IdeasBento({ icons }: { icons: Record<string, ReactNode> }) {
  const main = FEATURED.map((k) => APP_IDEAS.find((i) => i.key === k)!);
  const rest = APP_IDEAS.filter((i) => !FEATURED.includes(i.key));
  return (
    <div className="ix-bento">
      {main.map((i, n) => (
        <article className={`ix-feat ix-f${n + 1}`} key={i.key}>
          <div className="ix-feat-txt">
            <span className="ix-ic">{icons[i.key]}</span>
            <h3>{i.title}</h3>
            <p>{i.text}</p>
          </div>
          <Mock k={i.key} />
        </article>
      ))}
      <div className="ix-rest">
        {rest.map((i) => (
          <div className="ix-pill" key={i.key} title={i.text}>
            <span className="ix-ic sm">{icons[i.key]}</span>
            <span>
              <b>{i.title}</b>
              <small>{APP_BEFORE_AFTER[i.key]?.after}</small>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Wersja B: "zamiast" i "teraz" - problem firmy przekreślony, rozwiązanie w kolorze. */
export function IdeasSwap({ icons }: { icons: Record<string, ReactNode> }) {
  return (
    <div className="ix-swap">
      {APP_IDEAS.map((i, n) => {
        const ba = APP_BEFORE_AFTER[i.key];
        return (
          <article className={`ix-row c${(n % 4) + 1}`} key={i.key}>
            <header>
              <span className="ix-ic">{icons[i.key]}</span>
              <h3>{i.title}</h3>
            </header>
            <div className="ix-ba">
              <p className="was">
                <small>Zamiast</small>
                <s>{ba?.before}</s>
              </p>
              <span className="ix-arrow" aria-hidden="true">
                →
              </span>
              <p className="now">
                <small>Teraz</small>
                {ba?.after}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
