/** Budowlani: plakat z rysunkiem technicznym domu, wielkie numery pozycji, kroki ułożone jak kondygnacje. */
import Link from "next/link";

import { currentPortal } from "@/lib/portal";
import {
  CityLinks, citiesHeading, FaqList, firmHref, GoogleNote, heroSub, type HomeProps, kicker, Numbers, OwnerCta, QuickLinks,
  rankingHeading, SearchForm, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

/** Przekrój domu z liniami wymiarowymi (bez liczb). */
function HouseDrawing() {
  return (
    <svg className="bd-house" viewBox="0 0 640 520" aria-hidden="true" focusable="false">
      <g className="bd-thin">
        <path d="M60 470H600M90 500H560M90 490V510M560 490V510M325 490V510M30 180V430M20 180H40M20 430H40M20 300H40" />
        <path d="M120 430V470M530 430V470M325 40V70" />
        <path d="M150 300H500M325 180V430" strokeDasharray="6 8" />
      </g>
      <g className="bd-thick">
        <path d="M80 200L325 60L570 200" />
        <path d="M120 180V430H530V180" />
        <path d="M120 300H530" />
        <path d="M100 430H550V450H100Z" />
        <path d="M430 118V70H470V142" />
        <path d="M170 335H260V395H170ZM215 335V395M170 365H260" />
        <path d="M390 335H470V430H390Z" />
        <path d="M190 215H270V270H190ZM380 215H460V270H380ZM230 215V270M420 215V270" />
        <path d="M285 430V412H305V394H325V376H345V358H365V340" />
      </g>
      <g className="bd-hatch">
        {Array.from({ length: 22 }, (_, i) => (
          <path key={i} d={`M${104 + i * 20} 450L${118 + i * 20} 430`} />
        ))}
      </g>
    </svg>
  );
}

export function BudowlaneHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="bd-hero">
        <div className="wrap">
          <HouseDrawing />
          <h1>
            <TitleParts />
          </h1>
          <p className="ph-lead">{texts.homeHeroLead}</p>
        </div>
        <div className="bd-slab">
          <div className="wrap">
            <p>{heroSub}</p>
            <SearchForm cities={cities} missing={missing} />
          </div>
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec" id="ranking">
          <div className="wrap">
            <h2>{rankingHeading}</h2>
            <ol className="bd-rows">
              {top.map((f) => (
                <li key={f.listingId}>
                  <Link href={firmHref(f)}>
                    <span className="bd-no">{f.position}</span>
                    <span className="bd-name">{f.name}</span>
                    <span className="bd-city">
                      {f.cityName}
                      <GoogleNote f={f} />
                    </span>
                    <span className="bd-score">
                      {f.score}
                      <small>/100</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
            <QuickLinks />
          </div>
        </section>
      )}
      <section className="bd-floors">
        <div className="wrap">
          <h2>{texts.homeStepsHeading}</h2>
          <StepsList />
        </div>
      </section>
      <section className="bd-red">
        <div className="wrap">
          <Numbers stats={stats} />
          <p>{kicker(stats.firms)}</p>
        </div>
      </section>
      <section className="ph-sec" id="miasta">
        <div className="wrap">
          <h2>{citiesHeading}</h2>
          <CityLinks cities={cities} />
        </div>
      </section>
      <section className="bd-black">
        <div className="wrap bd-whywrap">
          <div>
            <WhyText />
          </div>
          <WhyList />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap bd-faqwrap">
          <div>
            <h2>Najczęstsze pytania</h2>
            <FaqList />
          </div>
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
