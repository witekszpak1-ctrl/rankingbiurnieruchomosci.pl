/** Firmy OZE, styl "Konkret": panel z tekstem i zdjęcie obok siebie, szeryf w nagłówkach, zieleń i słoneczny żółty. */
import { currentPortal } from "@/lib/portal";
import { Photo } from "./Photo";
import {
  Checks, citiesHeading, CityLinks, FaqList, FirmCard, FirmRow, type HomeProps, Numbers, OwnerCta, QuickLinks,
  rankingHeading, RankingLinks, SearchForm, SectionHead, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

export function OzeHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="oz-hero">
        <div className="oz-panel">
          <h1>
            <TitleParts />
          </h1>
          <p className="ph-lead">{texts.homeHeroLead}</p>
          <SearchForm cities={cities} missing={missing} />
          <Checks />
        </div>
        <div className="oz-photo">
          <Photo n={1} sizes="(max-width: 900px) 100vw, 50vw" priority />
        </div>
      </section>
      <section className="oz-numbers">
        <div className="wrap">
          <Numbers stats={stats} />
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap">
            <SectionHead title={rankingHeading}>
              <RankingLinks />
            </SectionHead>
            <div className="oz-rank">
              <FirmCard f={top[0]} />
              <div className="oz-rows">
                {top.slice(1).map((f) => (
                  <FirmRow key={f.listingId} f={f} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
      <section className="ph-sec ph-alt">
        <div className="wrap oz-steps">
          <h2>{texts.homeStepsHeading}</h2>
          <StepsList />
        </div>
      </section>
      <section className="ph-sec" id="miasta">
        <div className="wrap">
          <SectionHead title={citiesHeading}>
            <QuickLinks />
          </SectionHead>
          <CityLinks cities={cities} />
        </div>
      </section>
      <section className="oz-why">
        <div className="oz-photo">
          <Photo n={2} sizes="(max-width: 900px) 100vw, 45vw" />
        </div>
        <div className="oz-dark">
          <WhyText />
          <WhyList />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap oz-faq">
          <h2>Najczęstsze pytania</h2>
          <FaqList />
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
