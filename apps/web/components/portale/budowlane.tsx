/** Firmy budowlane, styl "Plakat": zdjęcie budowy na całą górę, czarny pasek menu, ranking w wierszach z dużą liczbą. */
import { currentPortal } from "@/lib/portal";
import { Photo } from "./Photo";
import {
  Checks, citiesHeading, CityLinks, FaqList, FirmRow, type HomeProps, Numbers, OwnerCta, QuickLinks, rankingHeading,
  RankingLinks, SearchForm, SectionHead, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

export function BudowlaneHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="bd-hero">
        <Photo n={1} sizes="100vw" priority />
        <div className="wrap">
          <h1>
            <TitleParts />
          </h1>
          <p className="ph-lead">{texts.homeHeroLead}</p>
        </div>
      </section>
      <div className="wrap bd-search">
        <SearchForm cities={cities} missing={missing} />
        <Checks />
      </div>
      {top.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap">
            <SectionHead title={rankingHeading}>
              <RankingLinks />
            </SectionHead>
            <div className="bd-rows">
              {top.map((f) => (
                <FirmRow key={f.listingId} f={f} />
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="ph-sec ph-alt">
        <div className="wrap">
          <SectionHead title={texts.homeStepsHeading} />
          <StepsList />
        </div>
      </section>
      <section className="bd-why">
        <div className="bd-why-photo">
          <Photo n={2} sizes="(max-width: 900px) 100vw, 50vw" />
        </div>
        <div className="bd-why-text">
          <WhyText />
          <WhyList />
        </div>
      </section>
      <section className="ph-sec" id="miasta">
        <div className="wrap">
          <SectionHead title={citiesHeading}>
            <QuickLinks />
          </SectionHead>
          <CityLinks cities={cities} />
          <Numbers stats={stats} />
        </div>
      </section>
      <section className="ph-sec ph-alt">
        <div className="wrap bd-faq">
          <h2>Najczęstsze pytania</h2>
          <FaqList />
        </div>
        <div className="wrap">
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
