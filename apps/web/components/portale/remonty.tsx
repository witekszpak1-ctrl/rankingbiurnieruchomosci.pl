/** Firmy remontowe, styl "Mozaika": trzy zdjęcia wnętrz obok nagłówka i ranking jako duże kafle. */
import { currentPortal } from "@/lib/portal";
import { Photo } from "./Photo";
import {
  Checks, citiesHeading, CityLinks, FaqList, FirmCard, type HomeProps, Numbers, OwnerCta, QuickLinks, rankingHeading,
  RankingLinks, SearchForm, SectionHead, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

export function RemontyHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="rm-hero">
        <div className="wrap rm-open">
          <div className="rm-copy">
            <h1>
              <TitleParts />
            </h1>
            <p className="ph-lead">{texts.homeHeroLead}</p>
            <SearchForm cities={cities} missing={missing} />
            <Checks />
          </div>
          <div className="rm-mosaic">
            <Photo n={1} sizes="(max-width: 900px) 60vw, 330px" priority />
            <Photo n={2} sizes="(max-width: 900px) 40vw, 280px" />
            <Photo n={3} sizes="(max-width: 900px) 40vw, 280px" />
          </div>
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap">
            <SectionHead title={rankingHeading}>
              <RankingLinks />
            </SectionHead>
            <div className="rm-tiles">
              {top.slice(0, 5).map((f) => (
                <FirmCard key={f.listingId} f={f} />
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="ph-sec">
        <div className="wrap rm-steps">
          <div>
            <h2>{texts.homeStepsHeading}</h2>
            <Numbers stats={stats} />
          </div>
          <StepsList />
        </div>
      </section>
      <section className="ph-sec rm-cities" id="miasta">
        <div className="wrap">
          <SectionHead title={citiesHeading}>
            <QuickLinks />
          </SectionHead>
          <CityLinks cities={cities} />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap">
          <div className="rm-why">
            <div>
              <WhyText />
            </div>
            <WhyList />
          </div>
          <div className="rm-faq">
            <h2>Najczęstsze pytania</h2>
            <FaqList />
          </div>
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
