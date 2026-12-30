/** Warsztaty: ciemna deska rozdzielcza. Wyniki to zegary, a miasta to tablice rejestracyjne. */
import Link from "next/link";

import { currentPortal } from "@/lib/portal";
import {
  CityLinks, citiesHeading, FaqList, firmHref, GoogleNote, heroSub, type HomeProps, kicker, Numbers, OwnerCta, QuickLinks,
  rankingHeading, SearchForm, StepsList, type TopFirm, TitleParts, WhyList, WhyText,
} from "./wspolne";
import { Gauge } from "./Wskaznik";

function Dial({ f }: { f: TopFirm }) {
  return (
    <li className={`ws-dial p${f.position}`}>
      <Link href={firmHref(f)}>
        <Gauge score={f.score} />
        <span className="ws-dialtext">
          <small>{`${f.position}. miejsce`}</small>
          <b>{f.name}</b>
          <span>
            {f.cityName} <GoogleNote f={f} />
          </span>
        </span>
      </Link>
    </li>
  );
}

export function WarsztatyHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="ws-hero">
        <div className="wrap">
          <h1>
            <TitleParts />
          </h1>
          <p className="ph-sub">{heroSub}</p>
          <SearchForm cities={cities} missing={missing} />
          {top.length > 0 && (
            <div className="ws-dash" id="ranking">
              <h2>{rankingHeading}</h2>
              <ol className="ws-dials">
                {top.slice(0, 3).map((f) => (
                  <Dial key={f.listingId} f={f} />
                ))}
              </ol>
              {top.length > 3 && (
                <ol className="ws-rest" start={4}>
                  {top.slice(3).map((f) => (
                    <li key={f.listingId}>
                      <Link href={firmHref(f)}>
                        <small>{f.position}</small>
                        <b>{f.name}</b>
                        <span>{f.cityName}</span>
                        <em>{f.score}</em>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              <QuickLinks />
            </div>
          )}
        </div>
      </section>
      <section className="ph-sec" id="miasta">
        <div className="wrap ws-plates">
          <h2>{citiesHeading}</h2>
          <CityLinks cities={cities} />
        </div>
      </section>
      <section className="ws-about">
        <div className="wrap">
          <div>
            <p className="ph-kicker">{kicker(stats.firms)}</p>
            <p className="ws-big">{texts.homeHeroLead}</p>
          </div>
          <Numbers stats={stats} />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap ws-cols">
          <div>
            <h2>{texts.homeStepsHeading}</h2>
            <StepsList />
          </div>
          <div>
            <h2>Najczęstsze pytania</h2>
            <FaqList />
          </div>
        </div>
      </section>
      <section className="ws-check">
        <div className="wrap">
          <WhyText />
          <WhyList />
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
