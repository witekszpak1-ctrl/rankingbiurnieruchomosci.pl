/** Lecznice: ciepły, spokojny układ. Obok wyszukiwarki pierwsza lecznica rankingu, pozostałe na krótkiej liście. */
import Link from "next/link";

import { FirmImage } from "@/components/FirmImage";
import { currentPortal } from "@/lib/portal";
import {
  Checks, CityLinks, citiesHeading, FaqList, firmHref, GoogleNote, heroSub, type HomeProps, kicker, Numbers, OwnerCta, QuickLinks,
  rankingHeading, SearchForm, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

function Paw({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <circle cx="32" cy="41" r="13" />
      <circle cx="13" cy="28" r="6" />
      <circle cx="25" cy="17" r="6" />
      <circle cx="39" cy="17" r="6" />
      <circle cx="51" cy="28" r="6" />
    </svg>
  );
}

export function WeterynarzeHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  const [first, ...rest] = top;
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
          {first && (
            <div className="wt-first">
              <Paw className="wt-paw a" />
              <Paw className="wt-paw b" />
              <Link href={firmHref(first)}>
                <span className={`wt-photo${first.coverUrl ? "" : " no-photo"}`}>
                  <FirmImage src={first.coverUrl ?? first.logoUrl} kind={first.coverUrl ? "cover" : "logo"} name={first.name} size="lg" />
                </span>
                <span className="wt-card">
                  <small>1. miejsce w rankingu</small>
                  <b>{first.name}</b>
                  <span>
                    {first.cityName} <GoogleNote f={first} />
                  </span>
                  <em>{first.score}/100</em>
                </span>
              </Link>
            </div>
          )}
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap wt-steps">
          <h2>{texts.homeStepsHeading}</h2>
          <StepsList />
        </div>
      </section>
      <section className="wt-cream" id="miasta">
        <div className="wrap">
          <h2>{citiesHeading}</h2>
          <CityLinks cities={cities} />
          <QuickLinks />
        </div>
      </section>
      {rest.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap wt-rank">
            <div>
              <h2>{rankingHeading}</h2>
              <p className="ph-lead">{heroSub}</p>
              <Link className="btn-outline" href="/metodologia">
                Jak liczymy wynik
              </Link>
            </div>
            <ol className="wt-list">
              {top.map((f) => (
                <li key={f.listingId}>
                  <Link href={firmHref(f)}>
                    <FirmImage src={f.logoUrl} kind="logo" name={f.name} size="sm" />
                    <span>
                      <b>{f.name}</b>
                      <small>
                        {f.cityName} <GoogleNote f={f} />
                      </small>
                    </span>
                    <em>{f.score}</em>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      <section className="wt-navy">
        <div className="wrap">
          <div>
            <WhyText />
            <p className="wt-src">{kicker(stats.firms)}</p>
          </div>
          <WhyList />
          <Numbers stats={stats} />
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
