import type { Metadata } from "next";
import { Arrow, Plus } from "@/components/Icons";
import { AppsChat } from "@/components/landing/AppsChat";
import { AppsShell, Md } from "@/components/landing/AppsShell";
import { APPS_CHAT_SUGG } from "@/lib/aplikacje";
import { BRAND } from "@/lib/landing";
import { wiedza, type Problem } from "@/lib/aplikacje-wiedza";

export const metadata: Metadata = {
  title: `Problemy firm, które rozwiązujemy | ${BRAND.name}`,
  description:
    "Najczęstsze problemy małych firm i biur nieruchomości: leady bez odpowiedzi, oferty w Wordzie, klienci w Excelu, zapomniane follow-upy. Jak je rozwiązać i ile czasu to oszczędza, z podanymi źródłami.",
};

/** Etykiety pól z bazy wiedzy, pisane językiem klienta. */
const LABEL: Record<string, string> = {
  Objawy: "Jak to wygląda na co dzień",
  Koszt: "Ile to kosztuje firmę",
  Rozwiązanie: "Jak to rozwiązujemy",
  Oszczędność: "Co to daje",
  Przykłady: "Przykłady",
  Źródła: "Źródła",
};

const GROUP_NAME: Record<string, string> = { "Problemy ogólne (każda branża)": "Każda firma" };

const tidy = (s: string) => s.replace(/Parafraza:\s*/g, "Typowe zdanie: ").replace(/\(parafraza\)/gi, "");

function ProblemCard({ p }: { p: Problem }) {
  const sol = p.fields.find((f) => f.label === "Rozwiązanie")?.text ?? "";
  return (
    <details className="wz-card" id={p.code.toLowerCase()}>
      <summary>
        <span className="wz-code">{p.code}</span>
        <span className="wz-sum">
          <b>{p.title}</b>
          {sol && (
            <small>
              <Md text={sol.split(/(?<=\.)\s/)[0]} />
            </small>
          )}
        </span>
        <span className="lp-faq-ic">
          <Plus />
        </span>
      </summary>
      <dl className="wz-fields">
        {p.fields.map((f) => (
          <div key={f.label} className={`wz-f wz-f-${f.label === "Rozwiązanie" ? "sol" : f.label === "Oszczędność" ? "win" : "x"}`}>
            <dt>{LABEL[f.label] ?? f.label}</dt>
            <dd>
              <Md text={tidy(f.text)} />
            </dd>
          </div>
        ))}
      </dl>
      <a className="wz-ask" href="/aplikacje#zapytaj">
        Mam ten problem, chcę rozwiązanie
        <Arrow />
      </a>
    </details>
  );
}

export default function Problemy() {
  const w = wiedza();
  const count = w.groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <AppsShell active="problemy">
      <section className="wz-hero">
        <div className="lp-wrap">
          <span className="lp-eyebrow">Baza wiedzy</span>
          <h1>
            Nie budujemy aplikacji.
            <br />
            <em>Rozwiązujemy problemy firm.</em>
          </h1>
          <p className="wz-lead">
            Zebraliśmy {count} problemów, które najczęściej zabierają czas małym firmom i biurom nieruchomości. Przy każdym: jak to wygląda na co dzień, ile
            kosztuje, jak to rozwiązać i ile można zyskać. Liczby podajemy tylko ze źródłem, a szacunki oznaczamy.
          </p>
          <div className="wz-hero-cta">
            <a className="lp-btn lp-btn-lg" href="#czat">
              Opisz swój problem asystentowi
              <Arrow />
            </a>
            <span>Asystent AI powie, jak to rozwiązać i ile czasu można zyskać.</span>
          </div>
        </div>
      </section>

      {w.top.length > 0 && (
        <section className="wz-top">
          <div className="lp-wrap">
            <h2>Kilka liczb, które dają do myślenia</h2>
            <ol>
              {w.top.map((t) => (
                <li key={t}>
                  <Md text={t} />
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="lp-sec wz-list">
        <div className="lp-wrap">
          <nav className="wz-chips" aria-label="Branże">
            {w.groups.map((g) => (
              <a key={g.slug} href={`#${g.slug}`}>
                {GROUP_NAME[g.title] ?? g.title} <small>{g.items.length}</small>
              </a>
            ))}
          </nav>
          {w.groups.map((g) => (
            <div key={g.slug} className="wz-group" id={g.slug}>
              <h2>{GROUP_NAME[g.title] ?? g.title}</h2>
              {g.intro && (
                <p className="wz-intro">
                  <Md text={g.intro} />
                </p>
              )}
              <div className="wz-cards">
                {g.items.map((p) => (
                  <ProblemCard key={p.code} p={p} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-sec lp-sec-tint wz-chat" id="czat">
        <div className="lp-wrap">
          <span className="lp-eyebrow">Nie ma tu Twojego problemu?</span>
          <h2>Opisz go, a powiemy, jak go rozwiązać</h2>
          <p className="wz-lead">
            Asystent AI zna wszystkie problemy z tej strony i nasze rozwiązania. Rozmowa dołączy się do zapytania na stronie{" "}
            <a href="/aplikacje#zapytaj">aplikacji</a>, więc nie musisz pisać dwa razy. Płacisz dopiero, gdy aplikacja Ci pasuje.
          </p>
          <AppsChat suggestions={APPS_CHAT_SUGG} />
          <a className="lp-btn lp-btn-lg wz-chat-cta" href="/aplikacje#zapytaj">
            Wyślij zapytanie
            <Arrow />
          </a>
        </div>
      </section>
    </AppsShell>
  );
}
