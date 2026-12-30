/** Lecznice weterynaryjne, styl "Morela": krem i morela, zdjęcie zwierzaka z kartą pierwszej lecznicy, miękkie karty. */
import Link from "next/link";

import { currentPortal } from "@/lib/portal";
import { Photo } from "./Photo";
import {
  Checks, citiesHeading, CityLinks, FaqList, FirmCard, firmHref, GoogleNote, type HomeProps, Numbers, OwnerCta,
  QuickLinks, rankingHeading, RankingLinks, SearchForm, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

export function WeterynarzeHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="wt-hero">
        <div className="wrap">
          <div className="wt-copy">
            <h1>
              <TitleParts />
            </h1>
            <p className="ph-lead">{texts.homeHeroLead}</p>
            <SearchForm cities={cities} missing={missing} />
            <Checks />
          </div>
          <div className="wt-photo">
            <Photo n={1} sizes="(max-width: 900px) 100vw, 540px" priority />
            {top.length > 0 && (
              <Link className="wt-float" href={firmHref(top[0])}>
                <small>1. miejsce w rankingu</small>
                <b>{top[0].name}</b>
                <span>
                  {top[0].cityName} <GoogleNote f={top[0]} />
                </span>
                <em>
                  {top[0].score}
                  <i>/100</i>
                </em>
              </Link>
            )}
          </div>
        </div>
      </section>
      <section className="ph-sec wt-steps">
        <div className="wrap">
          <h2>{texts.homeStepsHeading}</h2>
          <StepsList />
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec ph-alt" id="ranking">
          <div className="wrap">
            <h2>{rankingHeading}</h2>
            <div className="wt-cards">
              {top.map((f) => (
                <FirmCard key={f.listingId} f={f} />
              ))}
            </div>
            <RankingLinks />
          </div>
        </section>
      )}
      <section className="ph-sec" id="miasta">
        <div className="wrap">
          <h2>{citiesHeading}</h2>
          <CityLinks cities={cities} />
          <QuickLinks />
        </div>
      </section>
      <section className="wt-why">
        <div className="wrap">
          <div className="wt-why-text">
            <WhyText />
            <WhyList />
          </div>
          <div className="wt-why-photo">
            <Photo n={2} sizes="(max-width: 900px) 100vw, 480px" />
            <Numbers stats={stats} />
          </div>
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap wt-faq">
          <h2>Najczęstsze pytania</h2>
          <FaqList />
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
