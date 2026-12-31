/** Kliniki estetyczne, styl "Atelier": białe karty z miękkim cieniem na chłodnej bieli, grafit i róż, cztery kategorie z ikonami. */
import { currentPortal } from "@/lib/portal";
import { Photo } from "./Photo";
import { ZabiegIcon, type ZabiegIconName } from "./ZabiegIcon";
import {
  Checks, citiesHeading, CityLinks, FaqList, FirmCard, FirmRow, type HomeProps, Numbers, OwnerCta, QuickLinks,
  rankingHeading, RankingLinks, SearchForm, StepsList, TitleParts, WhyList, WhyText,
} from "./wspolne";

/** Cztery kategorie portalu (decyzja właściciela 31.12.2026), w kolejności grup usług z portals/estetyka.ts. */
const CATEGORIES: { icon: ZabiegIconName; title: string; items: string[] }[] = [
  { icon: "estetyczna", title: "Medycyna estetyczna", items: ["Toksyna botulinowa", "Kwas hialuronowy", "Mezoterapia"] },
  { icon: "chirurgia", title: "Chirurgia plastyczna", items: ["Nos i powieki", "Piersi", "Liposukcja"] },
  { icon: "skora", title: "Dermatologia i lasery", items: ["Blizny", "Przebarwienia", "Naczynka"] },
  { icon: "wlosy", title: "Przeszczep włosów", items: ["Metoda FUE", "Metoda FUT", "Konsultacja trychologiczna"] },
];

export function EstetykaHome({ cities, stats, top, missing }: HomeProps) {
  const { texts } = currentPortal();
  return (
    <div className="ph">
      <section className="es-hero">
        <div className="wrap">
          <h1>
            <TitleParts />
          </h1>
          <div className="es-open">
            <p className="ph-lead">{texts.homeHeroLead}</p>
            <div>
              <SearchForm cities={cities} missing={missing} />
              <Checks />
            </div>
          </div>
        </div>
        <div className="wrap es-pics">
          <Photo n={1} sizes="(max-width: 900px) 100vw, 68vw" priority />
          <Photo n={3} sizes="(max-width: 900px) 40vw, 30vw" />
        </div>
      </section>
      <section className="ph-sec es-cats" id="kategorie">
        <div className="wrap">
          <h2>Cztery rodzaje klinik, jeden ranking</h2>
          <ul>
            {CATEGORIES.map((c) => (
              <li key={c.title}>
                <span className="es-tile">
                  <ZabiegIcon name={c.icon} />
                </span>
                <h3>{c.title}</h3>
                {c.items.map((i) => (
                  <span key={i}>{i}</span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      </section>
      {top.length > 0 && (
        <section className="ph-sec ph-alt" id="ranking">
          <div className="wrap es-rank">
            <div className="es-label">
              <h2>{rankingHeading}</h2>
              <RankingLinks />
            </div>
            <div>
              <div className="es-duo">
                {top.slice(0, 2).map((f) => (
                  <FirmCard key={f.listingId} f={f} />
                ))}
              </div>
              <div className="es-rows">
                {top.slice(2).map((f) => (
                  <FirmRow key={f.listingId} f={f} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
      {cities.length > 0 && (
        <section className="ph-sec" id="miasta">
          <div className="wrap es-rank">
            <div className="es-label">
              <h2>{citiesHeading}</h2>
              <QuickLinks />
            </div>
            <CityLinks cities={cities} />
          </div>
        </section>
      )}
      <section className="es-room">
        <Photo n={2} sizes="100vw" />
        <div className="wrap">
          <div className="es-sheet">
            <h2>{texts.homeStepsHeading}</h2>
            <StepsList />
          </div>
        </div>
      </section>
      <section className="ph-sec">
        <div className="wrap es-why">
          <WhyText />
          <WhyList />
          {stats.firms > 0 && <Numbers stats={stats} />}
        </div>
      </section>
      <section className="ph-sec ph-alt">
        <div className="wrap es-rank">
          <div className="es-label">
            <h2>Najczęstsze pytania</h2>
          </div>
          <FaqList />
        </div>
        <div className="wrap">
          <OwnerCta />
        </div>
      </section>
    </div>
  );
}
