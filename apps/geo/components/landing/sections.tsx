import type { CSSProperties, ReactNode } from "react";

import { Icon, LogoMark } from "@/components/ui/Icon";
import { Gauge } from "@/components/ui/ui";
import { formatInt } from "@/lib/chart";
import type { LandingData } from "@/lib/landing-repo";
import { SCORE_BANDS } from "@/lib/score";

import { AreaChart, EngineShareList, MockLines, SkeletonBars, SourceList } from "./charts";
import { ENGINE_LIST, EngineLogo } from "./EngineLogo";
import { ProductTabs, type ProductTab } from "./ProductTabs";

/** Sekcje strony głównej AI Stats renderowane po stronie serwera (orbita w nagłówku, podgląd panelu, rozmowa z AI). */

const LIVE = ENGINE_LIST.filter((e) => !e.soon);

/** Orbita w nagłówku: przerywane linie, znak AI Stats i znaki asystentów AI na okręgu. */
export function Orbit() {
  const cx = 330;
  const cy = 300;
  const r = 215;
  const at = (deg: number) => ({ x: cx + r * Math.cos((deg * Math.PI) / 180), y: cy + r * Math.sin((deg * Math.PI) / 180) });
  const core = at(225);
  const angles = [282, 330, 18, 66, 112, 160];
  return (
    <div className="orbit" aria-hidden="true">
      <svg className="orbit-lines" viewBox="0 0 600 600" fill="none">
        <rect x={core.x} y={core.y} width="300" height="290" />
        <circle cx={cx} cy={cy} r={r} />
        <line x1={core.x - 30} y1={core.y - 30} x2={cx + 200} y2={cy + 200} />
        <line x1="-400" y1={core.y + 95} x2="600" y2={core.y + 95} />
        <line x1={core.x} y1={core.y - 60} x2={core.x} y2="600" />
      </svg>
      <span className="orbit-core" style={{ left: `${(core.x / 600) * 100}%`, top: `${(core.y / 600) * 100}%` }}>
        <LogoMark size={76} />
      </span>
      {LIVE.map((e, i) => {
        const p = at(angles[i % angles.length]);
        return (
          <span
            key={e.key}
            className="orbit-tile"
            style={{ left: `${(p.x / 600) * 100}%`, top: `${(p.y / 600) * 100}%`, "--d": `${i * -1.3}s` } as CSSProperties}
          >
            <EngineLogo engine={e.key} size={26} />
            <em>{e.name}</em>
          </span>
        );
      })}
    </div>
  );
}

/** Nakładające się kółka ze znakami asystentów (jak awatary). */
export function EngineStack({ size = 34 }: { size?: number }) {
  return (
    <span className="estack" aria-hidden="true">
      {LIVE.slice(0, 4).map((e) => (
        <span key={e.key} style={{ width: size, height: size }}>
          <EngineLogo engine={e.key} size={Math.round(size * 0.56)} />
        </span>
      ))}
    </span>
  );
}

function PvHead({ title, sub, chip }: { title: string; sub: string; chip: ReactNode }) {
  return (
    <div className="pv-h">
      <div>
        <h4>{title}</h4>
        <p>{sub}</p>
      </div>
      {chip}
    </div>
  );
}

const TABS: ProductTab[] = [
  { key: "przeglad", icon: "chart", title: "Przegląd", sub: "Odpowiedzi AI na żywo" },
  { key: "asystenci", icon: "sparkle", title: "Asystenci AI", sub: "6 silników w jednym" },
  { key: "konkurenci", icon: "users", title: "Konkurenci", sub: "Kogo poleca AI" },
  { key: "zrodla", icon: "link", title: "Źródła", sub: "Skąd AI to wie" },
  { key: "wynik", icon: "target", title: "Wynik 0-100", sub: "Jedna liczba" },
  { key: "plan", icon: "list", title: "Plan działań", sub: "Co poprawić" },
];

/** Podgląd panelu z zakładkami. Liczby tylko z danych (albo przykładowe w podglądzie lokalnym, z oznaczeniem). */
export function ProductPreview({ data }: { data: LandingData | null }) {
  const live = data?.live ?? null;
  const ex = data?.example ?? null;
  const chip = (
    <span className={`pv-chip${data?.demo ? " demo" : data ? "" : " ill"}`}>
      {data?.demo ? "dane przykładowe" : data ? `ostatnie ${live?.days ?? 30} dni` : "ilustracja"}
    </span>
  );
  const kpis: { label: string; value: number | null }[] = [
    { label: "Odpowiedzi AI w 30 dni", value: live ? live.total : null },
    { label: "Miast z pomiarem", value: data ? data.stats.cities : null },
    { label: "Firm w odpowiedziach", value: data ? data.stats.companies : null },
  ];
  const topMax = Math.max(1, ...(ex?.top ?? []).map((t) => t.answers));
  return (
    <ProductTabs tabs={TABS}>
      <div>
        <PvHead title="Widoczność w AI" sub="Odpowiedzi asystentów na pytania klientów, dzień po dniu" chip={chip} />
        <div className="pv-kpis">
          {kpis.map((k) => (
            <div key={k.label} className="pv-kpi">
              <span>{k.label}</span>
              {k.value === null ? <i className="sk-line lg" /> : <b>{formatInt(k.value)}</b>}
            </div>
          ))}
        </div>
        <div className="pv-chart">
          {live && live.daily.some((d) => d.count > 0) ? (
            <AreaChart id="pv-area" points={live.daily} label={`Odpowiedzi AI dzień po dniu, ostatnie ${live.days} dni`} />
          ) : (
            <MockLines id="pv-mock" />
          )}
        </div>
      </div>
      <div>
        <PvHead title="Asystenci AI" sub="Jak często asystent wymienia konkretną firmę z katalogu" chip={chip} />
        {live && live.engines.length ? <EngineShareList engines={live.engines} /> : <SkeletonBars rows={6} logos={LIVE.map((e) => e.key)} />}
      </div>
      <div>
        <PvHead title="Konkurenci" sub={ex ? `Firmy najczęściej wymieniane w odpowiedziach, ${ex.city}` : "Firmy najczęściej wymieniane w Twoim mieście"} chip={chip} />
        {ex && ex.top.length ? (
          <ul className="lp-bars">
            {ex.top.map((t, i) => (
              <li key={`${t.brandId ?? t.domain ?? t.name}`}>
                <span className="lp-bars-l">
                  <span className="lp-rank">{i + 1}</span>
                  <span>
                    <b>{t.name}</b>
                    <small>{t.domain ?? "firma z odpowiedzi AI"}</small>
                  </span>
                </span>
                <span className="lp-track" role="presentation">
                  <i style={{ width: `${(t.answers / topMax) * 100}%` }} />
                </span>
                <span className="lp-bars-v">
                  {t.answers} z {ex.sample}
                </span>
              </li>
            ))}
            <li className="lp-you">
              <span className="lp-bars-l">
                <span className="lp-rank">?</span>
                <span>
                  <b>Twoja firma</b>
                  <small>sprawdź w darmowym audycie</small>
                </span>
              </span>
              <span className="lp-track" role="presentation">
                <i style={{ width: 0 }} />
              </span>
              <span className="lp-bars-v">?</span>
            </li>
          </ul>
        ) : (
          <SkeletonBars rows={4} />
        )}
      </div>
      <div>
        <PvHead title="Źródła" sub="Strony, które asystenci AI cytują najczęściej" chip={chip} />
        {live && live.sources.length ? <SourceList sources={live.sources} total={live.total} /> : <SkeletonBars rows={5} />}
      </div>
      <div>
        <PvHead title="Wynik widoczności" sub="Jedna liczba 0-100 z wzmianek, poleceń i cytowań" chip={chip} />
        <div className="pv-score">
          <Gauge value={ex?.firm?.score ?? null} size="sm" legend={false} emptyLabel="Twój wynik" />
          <div>
            <b>{ex?.firm ? ex.firm.name : "Twoja firma"}</b>
            <p>
              {ex?.firm
                ? ex.firm.score === null
                  ? `Za mało danych: ${ex.firm.sample} odpowiedzi AI.`
                  : `Wynik z ${ex.firm.sample} odpowiedzi AI w mieście ${ex.city}.`
                : "Wpisz adres strony, a policzymy wynik z prawdziwych odpowiedzi AI w Twoim mieście."}
            </p>
            <ul className="pv-bands">
              {SCORE_BANDS.map((b) => (
                <li key={b.key}>
                  <i className={`b-${b.tone}`} /> {b.from}-{b.to} {b.label.toLowerCase()}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div>
        <PvHead title="Plan działań" sub="Kroki, które wynikają z liczb w raporcie" chip={<span className="pv-chip ill">przykład zadań</span>} />
        <ul className="pv-plan">
          {[
            ["Sprawdź firmy, które AI poleca zamiast Ciebie", true],
            ["Zadbaj o obecność w serwisach, które AI cytuje", true],
            ["Uzupełnij profil w katalogu: usługi, ceny, kontakt", false],
            ["Zmierz ponownie za tydzień i porównaj wynik", false],
          ].map(([t, done]) => (
            <li key={String(t)} className={done ? "done" : ""}>
              <span className="pv-check">{done ? <Icon name="check" size={13} strokeWidth={3} /> : null}</span>
              {t}
            </li>
          ))}
        </ul>
      </div>
    </ProductTabs>
  );
}

/** Ilustracja rozmowy z asystentem AI (bez prawdziwych nazw firm). */
export function ChatMock() {
  return (
    <div className="chat">
      <div className="chat-q">
        <span className="chat-av">Ty</span>
        <p>Jakie biuro nieruchomości polecasz w Gdańsku?</p>
      </div>
      <div className="chat-a">
        <span className="chat-ai">
          <EngineLogo engine="chatgpt" size={20} />
        </span>
        <div>
          <p>Oto biura, które klienci w Gdańsku polecają najczęściej:</p>
          <ol>
            <li><b>Biuro A</b> - duży wybór mieszkań i dobre opinie</li>
            <li><b>Biuro B</b> - specjalizuje się w rynku pierwotnym</li>
            <li><b>Biuro C</b> - szybkie terminy i jasne zasady</li>
          </ol>
          <span className="chat-miss">
            <Icon name="alert" size={14} /> Twojej firmy nie ma w tej odpowiedzi
          </span>
        </div>
      </div>
      <div className="chat-in">
        <span>Zapytaj o swoją branżę...</span>
        <Icon name="arrow" size={16} />
      </div>
      <p className="chat-by">
        <LogoMark size={14} /> Ilustracja. W raporcie widzisz prawdziwe odpowiedzi z datą.
      </p>
    </div>
  );
}
