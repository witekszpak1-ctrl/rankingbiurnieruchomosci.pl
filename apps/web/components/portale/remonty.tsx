/** Firmy remontowe: mozaika kafli ze zdjęciami firm i miasta jako próbki farby. */
import Link from "next/link";

import { FirmImage } from "@/components/FirmImage";
import { currentPortal } from "@/lib/portal";
import {
  Checks, CityLinks, citiesHeading, FaqList, firmHref, GoogleNote, heroSub, type HomeProps, kicker, Numbers, OwnerCta, QuickLinks,
  rankingHeading, SearchForm, StepsList, type TopFirm, TitleParts, WhyList, WhyText,
} from "./wspolne";

function Tile({ f }: { f: TopFirm }) {
  return (
    <Link href={firmHref(f)} className={`rm-tile${f.coverUrl ? "" : " no-photo"}`}>
      <FirmImage src={f.coverUrl ?? f.logoUrl} kind={f.coverUrl ? "og" : "logo"} name={f.name} size="lg" />
      <span className="rm-place">{f.position}</span>
      <span className="rm-label">
        <b>{f.name}</b>
        <small>
          {f.cityName} <GoogleNote f={f} />
        </small>
        <em>{f.score}/100</em>
      </span>
    </Link>
  );
}

export function RemontyHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="rm-hero">
        <div className="wrap rm-open">
          <div className="rm-copy">
            <p className="ph-kicker">{kicker(stats.firms)}</p>
            <h1>
              <TitleParts />
            </h1>
            <p className="ph-lead">{texts.homeHeroLead}</p>
            <SearchForm cities={cities} missing={missing} />
            <Checks />
          </div>
          <div className="rm-swatches" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap">
            <div className="rm-head">
              <h2>{rankingHeading}</h2>
              <p>
                {`${heroSub}. `}
                <Link href="/metodologia">Jak liczymy wynik</Link>
              </p>
            </div>
            <div className="rm-mosaic">
              {top.map((f) => (
                <Tile key={f.listingId} f={f} />
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="rm-green" id="miasta">
        <div className="wrap">
          <h2>{citiesHeading}</h2>
          <CityLinks cities={cities} />
          <QuickLinks />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap rm-steps">
          <h2>{texts.homeStepsHeading}</h2>
          <StepsList />
        </div>
      </section>
      <section className="rm-numbers">
        <div className="wrap">
          <Numbers stats={stats} />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap rm-bottom">
          <div className="rm-whybox">
            <WhyText />
            <WhyList />
          </div>
          <div className="rm-faqbox">
            <h2>Najczęstsze pytania</h2>
            <FaqList />
          </div>
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
