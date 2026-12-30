/** Firmy przeprowadzkowe, styl "Metropolia": wszystko na osi, wyszukiwarka jak pigułka i szerokie zdjęcie pod nią. */
import { currentPortal } from "@/lib/portal";
import { Photo } from "./Photo";
import {
  Checks, citiesHeading, CityLinks, FaqList, FirmRow, type HomeProps, Numbers, OwnerCta, QuickLinks, rankingHeading,
  RankingLinks, SearchForm, StepsList, TitleParts, WhyList, WhyText,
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
          <p className="ph-lead">{texts.homeHeroLead}</p>
          <SearchForm cities={cities} missing={missing} />
          <Checks />
        </div>
        <div className="pr-photo">
          <Photo n={1} sizes="(max-width: 1400px) 100vw, 1360px" priority />
        </div>
      </section>
      <section className="pr-steps">
        <div className="wrap">
          <h2>{texts.homeStepsHeading}</h2>
          <StepsList />
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap">
            <h2>{rankingHeading}</h2>
            <div className="pr-list">
              {top.map((f) => (
                <FirmRow key={f.listingId} f={f} />
              ))}
            </div>
            <RankingLinks />
          </div>
        </section>
      )}
      <section className="ph-sec ph-alt" id="miasta">
        <div className="wrap">
          <h2>{citiesHeading}</h2>
          <CityLinks cities={cities} />
          <QuickLinks />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap pr-why">
          <div className="pr-why-photo">
            <Photo n={2} sizes="(max-width: 900px) 100vw, 520px" />
          </div>
          <div>
            <WhyText />
            <WhyList />
          </div>
        </div>
        <div className="wrap">
          <Numbers stats={stats} />
        </div>
      </section>
      <section className="ph-sec ph-alt">
        <div className="wrap pr-faq">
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
