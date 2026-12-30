/** Biura rachunkowe, styl "Granat": szeroki nagłówek, zdjęcie na całą szerokość, ranking jako tabela w karcie. */
import { currentPortal } from "@/lib/portal";
import { Photo } from "./Photo";
import {
  Checks, citiesHeading, CityLinks, FaqList, FirmRow, type HomeProps, Numbers, OwnerCta, QuickLinks, rankingHeading,
  RankingLinks, SearchForm, SectionHead, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

export function RachunkoweHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="rk-hero">
        <div className="wrap">
          <h1>
            <TitleParts />
          </h1>
          <div className="rk-open">
            <p className="ph-lead">{texts.homeHeroLead}</p>
            <div>
              <SearchForm cities={cities} missing={missing} />
              <Checks />
            </div>
          </div>
          <div className="rk-photo">
            <Photo n={1} sizes="(max-width: 1240px) 100vw, 1200px" priority />
            <Numbers stats={stats} />
          </div>
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap rk-two">
            <div className="rk-side">
              <h2>{rankingHeading}</h2>
              <RankingLinks />
            </div>
            <div className="rk-table">
              {top.map((f) => (
                <FirmRow key={f.listingId} f={f} />
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="ph-sec ph-alt" id="miasta">
        <div className="wrap">
          <SectionHead title={citiesHeading}>
            <QuickLinks />
          </SectionHead>
          <CityLinks cities={cities} />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap">
          <SectionHead title={texts.homeStepsHeading} />
          <StepsList />
        </div>
      </section>
      <section className="ph-sec rk-navy">
        <div className="wrap rk-why">
          <div>
            <WhyText />
          </div>
          <WhyList />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap rk-two">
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
