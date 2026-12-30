/** Przeprowadzki: trasa między miastami. Najpierw miasta, ranking to etykiety paczek przewijane w bok. */
import Link from "next/link";

import { currentPortal } from "@/lib/portal";
import {
  CityLinks, citiesHeading, FaqList, firmHref, GoogleNote, heroSub, type HomeProps, kicker, Numbers, OwnerCta, QuickLinks,
  rankingHeading, SearchForm, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

export function PrzeprowadzkiHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="pr-hero">
        <div className="wrap">
          <h1>
            <TitleParts />
          </h1>
          <SearchForm cities={cities} missing={missing} />
          <p className="ph-sub">{heroSub}</p>
        </div>
        <svg className="pr-road" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className="pr-lane" d="M-20 96C180 10 320 10 480 74S800 150 960 80 1260 6 1460 70" />
          <path className="pr-dash" d="M-20 96C180 10 320 10 480 74S800 150 960 80 1260 6 1460 70" />
        </svg>
      </section>
      <section className="pr-cities" id="miasta">
        <div className="wrap">
          <h2>{citiesHeading}</h2>
          <CityLinks cities={cities} limit={24} />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap pr-route">
          <h2>{texts.homeStepsHeading}</h2>
          <p className="ph-lead">{texts.homeHeroLead}</p>
          <StepsList />
        </div>
      </section>
      {top.length > 0 && (
        <section className="pr-labels" id="ranking">
          <div className="wrap">
            <h2>{rankingHeading}</h2>
            <QuickLinks />
          </div>
          <ol className="pr-strip" tabIndex={0} aria-label={rankingHeading}>
            {top.map((f) => (
              <li key={f.listingId}>
                <Link href={firmHref(f)}>
                  <span className="pr-top">
                    <span>{f.cityName}</span>
                    <b>{f.position}</b>
                  </span>
                  <span className="pr-firm">{f.name}</span>
                  <span className="pr-bars" aria-hidden="true" />
                  <span className="pr-foot">
                    <span>
                      <b>{f.score}</b>/100
                    </span>
                    <GoogleNote f={f} />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
      <section className="pr-num">
        <div className="wrap">
          <p>{kicker(stats.firms)}</p>
          <Numbers stats={stats} />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap pr-why">
          <WhyText />
          <WhyList />
        </div>
      </section>
      <section className="ph-sec pr-soft">
        <div className="wrap pr-faq">
          <h2>Najczęstsze pytania</h2>
          <FaqList />
        </div>
      </section>
      <section className="pr-owner">
        <div className="wrap">
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
