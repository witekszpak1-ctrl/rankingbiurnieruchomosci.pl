/** Warsztaty samochodowe, styl "Noc": ciemna strona, zdjęcie z warsztatu wtapia się w tło, bursztyn jako akcent. */
import { currentPortal } from "@/lib/portal";
import { Photo } from "./Photo";
import {
  Checks, citiesHeading, CityLinks, FaqList, FirmCard, FirmRow, type HomeProps, Numbers, OwnerCta, QuickLinks,
  rankingHeading, RankingLinks, SearchForm, SectionHead, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

export function WarsztatyHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="wa-hero">
        <Photo n={1} sizes="(max-width: 900px) 100vw, 75vw" priority />
        <div className="wrap">
          <div className="wa-copy">
            <h1>
              <TitleParts />
            </h1>
            <p className="ph-lead">{texts.homeHeroLead}</p>
            <SearchForm cities={cities} missing={missing} />
            <Checks />
          </div>
          <Numbers stats={stats} />
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap">
            <SectionHead title={rankingHeading}>
              <RankingLinks />
            </SectionHead>
            <div className="wa-podium">
              {top.slice(0, 3).map((f) => (
                <FirmCard key={f.listingId} f={f} />
              ))}
            </div>
            {top.length > 3 && (
              <div className="wa-rows">
                {top.slice(3).map((f) => (
                  <FirmRow key={f.listingId} f={f} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
      <section className="ph-sec ph-alt" id="miasta">
        <div className="wrap wa-cities">
          <div>
            <h2>{citiesHeading}</h2>
            <QuickLinks />
          </div>
          <div>
            <CityLinks cities={cities} />
          </div>
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap">
          <SectionHead title={texts.homeStepsHeading} />
          <StepsList />
        </div>
      </section>
      <section className="ph-sec wa-why">
        <div className="wrap">
          <div className="wa-why-photo">
            <Photo n={2} sizes="(max-width: 900px) 100vw, 560px" />
          </div>
          <div>
            <WhyText />
            <WhyList />
          </div>
        </div>
      </section>
      <section className="ph-sec ph-alt">
        <div className="wrap wa-faq">
          <h2>Najczęstsze pytania</h2>
          <FaqList />
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
