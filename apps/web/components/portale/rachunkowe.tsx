/** Biura rachunkowe: zestawienie jak w księdze. Tabela rankingu stoi od razu w pierwszym ekranie. */
import Link from "next/link";

import { currentPortal } from "@/lib/portal";
import { unitForms } from "@/lib/unit";
import {
  Checks, CityLinks, citiesHeading, FaqList, firmHref, GoogleNote, heroSub, type HomeProps, kicker, Numbers, OwnerCta,
  QuickLinks, rankingHeading, SearchForm, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

export function RachunkoweHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  const u = unitForms();
  return (
    <div className="ph">
      <section className="rk-hero">
        <div className="wrap">
          <p className="ph-kicker">{kicker(stats.firms)}</p>
          <h1>
            <TitleParts />
          </h1>
          <div className="rk-open">
            <div className="rk-copy">
              <p className="ph-sub">{heroSub}</p>
              <p className="ph-lead">{texts.homeHeroLead}</p>
              <SearchForm cities={cities} missing={missing} />
              <Checks />
            </div>
            {top.length > 0 && (
              <div className="rk-ledger" id="ranking">
                <h2>{rankingHeading}</h2>
                <table>
                  <thead>
                    <tr>
                      <th>Lp.</th>
                      <th>{u.cap(u.sg.nom)}</th>
                      <th className="num">Wynik</th>
                    </tr>
                  </thead>
                  <tbody>
                    {top.map((f) => (
                      <tr key={f.listingId}>
                        <td>{f.position}</td>
                        <td>
                          <Link href={firmHref(f)}>{f.name}</Link>
                          <span className="rk-meta">
                            {f.cityName}
                            <GoogleNote f={f} />
                          </span>
                        </td>
                        <td className="num">
                          <b>{f.score}</b>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="rk-foot">
                  <Link href="/ranking">Cały ranking</Link>
                  <Link href="/metodologia">Jak liczymy wynik</Link>
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
      <section className="rk-sum">
        <div className="wrap">
          <Numbers stats={stats} />
        </div>
      </section>
      <section className="ph-sec" id="miasta">
        <div className="wrap rk-split">
          <div>
            <h2>{citiesHeading}</h2>
            <QuickLinks />
          </div>
          <div>
            <CityLinks cities={cities} />
          </div>
        </div>
      </section>
      <section className="ph-sec rk-soft">
        <div className="wrap rk-split">
          <h2>{texts.homeStepsHeading}</h2>
          <StepsList />
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap rk-split">
          <div>
            <WhyText />
          </div>
          <WhyList />
        </div>
      </section>
      <section className="ph-sec rk-line">
        <div className="wrap rk-split">
          <h2>Najczęstsze pytania</h2>
          <FaqList open />
        </div>
      </section>
      <section className="rk-owner">
        <div className="wrap">
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
