/** Firmy OZE: plakat z tarczą słońca i rankingiem w postaci pasków energii. */
import Link from "next/link";

import { currentPortal } from "@/lib/portal";
import {
  CityLinks, citiesHeading, FaqList, firmHref, GoogleNote, heroSub, type HomeProps, kicker, Numbers, OwnerCta, QuickLinks,
  rankingHeading, SearchForm, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

const RAYS = Array.from({ length: 25 }, (_, i) => -90 + i * 7.5);

/** Wschodzące słońce nad rzędami paneli: rysunek, nie wykres (żadnych liczb). */
function Sun() {
  return (
    <svg className="oz-sun" viewBox="0 0 600 360" aria-hidden="true" focusable="false">
      <g className="oz-rays">
        {RAYS.map((a) => (
          <path key={a} d="M300 96V36" transform={`rotate(${a} 300 300)`} />
        ))}
      </g>
      <path className="oz-disc" d="M120 300a180 180 0 0 1 360 0Z" />
      <path className="oz-ground" d="M-900 300H1500V360H-900Z" />
      <g className="oz-panels">
        <path d="M-900 300H1500M-900 318H1500M-900 340H1500" />
        {Array.from({ length: 81 }, (_, i) => (
          <path key={i} d={`M${300 + (i - 40) * 34} 300L${300 + (i - 40) * 58} 360`} />
        ))}
      </g>
    </svg>
  );
}

export function OzeHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="oz-hero">
        <div className="wrap">
          <h1>
            <TitleParts />
          </h1>
          <div className="oz-stage">
            <Sun />
            <div className="oz-panel">
              <p className="ph-sub">{heroSub}</p>
              <SearchForm cities={cities} missing={missing} />
              <p className="oz-kicker">{kicker(stats.firms)}</p>
            </div>
          </div>
        </div>
      </section>
      <section className="oz-black">
        <div className="wrap oz-intro">
          <p>{texts.homeHeroLead}</p>
          <Numbers stats={stats} />
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap">
            <div className="oz-head">
              <h2>{rankingHeading}</h2>
              <Link href="/metodologia">Jak liczymy wynik</Link>
            </div>
            <ol className="oz-bars">
              {top.map((f) => (
                <li key={f.listingId} style={{ ["--score" as string]: f.score }}>
                  <Link href={firmHref(f)}>
                    <span className="oz-fill" aria-hidden="true" />
                    <span className="oz-name">
                      <b>{f.name}</b>
                      <small>{f.cityName}</small>
                    </span>
                    <GoogleNote f={f} />
                    <span className="oz-score">{f.score}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      <section className="oz-lime">
        <div className="wrap">
          <h2>{texts.homeStepsHeading}</h2>
          <StepsList />
        </div>
      </section>
      <section className="ph-sec" id="miasta">
        <div className="wrap">
          <h2>{citiesHeading}</h2>
          <CityLinks cities={cities} />
          <QuickLinks />
        </div>
      </section>
      <section className="ph-sec oz-grey">
        <div className="wrap oz-two">
          <div>
            <WhyText />
            <WhyList />
          </div>
          <div>
            <h2>Najczęstsze pytania</h2>
            <FaqList />
          </div>
        </div>
      </section>
      <section className="oz-black oz-owner">
        <div className="wrap">
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
