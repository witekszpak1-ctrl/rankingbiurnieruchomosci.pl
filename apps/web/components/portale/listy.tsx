/** Ranking ogólnopolski i lista miast w portalach 2-8: te same dane, w każdym portalu inna forma. */
import Link from "next/link";

import type { CityRow } from "@/lib/catalog";
import { inCity } from "@/lib/cities";
import { nBiur } from "@/lib/plural";
import { capitalize, firmPhrase } from "@/lib/portal";
import { groupByVoivodeship, voivodeshipOf } from "@/lib/voivodeships";

import { THEME } from "./uklad";
import { FirmCard, FirmRow, type TopFirm } from "./wspolne";

const rows = (firms: TopFirm[]) => firms.map((f) => <FirmRow key={f.listingId} f={f} />);
const cards = (firms: TopFirm[]) => firms.map((f) => <FirmCard key={f.listingId} f={f} />);

export function RankingList({ firms }: { firms: TopFirm[] }) {
  switch (THEME) {
    case "oze": {
      const half = Math.ceil(firms.length / 2);
      return (
        <div className="sub-full rl-two">
          <div className="oz-rows">{rows(firms.slice(0, half))}</div>
          <div className="oz-rows">{rows(firms.slice(half))}</div>
        </div>
      );
    }
    case "remonty":
      return (
        <div className="sub-full">
          <div className="rm-tiles">{cards(firms.slice(0, 5))}</div>
          <div className="rl-cards">{rows(firms.slice(5))}</div>
        </div>
      );
    case "budowlane":
      return <div className="sub-full bd-rows">{rows(firms)}</div>;
    case "warsztaty":
      return (
        <div className="sub-full">
          <div className="rl-three">{cards(firms.slice(0, 3))}</div>
          <div className="wa-rows">{rows(firms.slice(3))}</div>
        </div>
      );
    case "przeprowadzki":
      return <div className="sub-full pr-list">{rows(firms)}</div>;
    case "weterynarze":
      return (
        <div className="sub-full">
          <div className="rl-three">{cards(firms.slice(0, 6))}</div>
          <div className="rl-cards">{rows(firms.slice(6))}</div>
        </div>
      );
    case "estetyka":
      return (
        <div className="sub-full">
          <div className="es-duo">{cards(firms.slice(0, 4))}</div>
          <div className="es-rows">{rows(firms.slice(4))}</div>
        </div>
      );
    default:
      return <div className="sub-full rk-table">{rows(firms)}</div>;
  }
}

const cityTitle = (name: string) => `${capitalize(firmPhrase("few"))} ${inCity(name)}`;

function CityList({ cities, className = "city-grid" }: { cities: CityRow[]; className?: string }) {
  return (
    <ul className={className}>
      {cities.map((c) => (
        <li key={c.slug}>
          <Link href={`/${c.slug}`} title={cityTitle(c.name)}>
            <b>{c.name}</b>
            <span>{nBiur(c.listings)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const byName = (a: CityRow, b: CityRow) => a.name.localeCompare(b.name, "pl");

/** Części strony "Miasta" (h2 i lista); SubPage układa je według portalu. */
export function cityParts(cities: CityRow[]): React.ReactNode {
  if (THEME === "rachunkowe") {
    // Skorowidz alfabetyczny.
    const letters = new Map<string, CityRow[]>();
    for (const c of [...cities].sort(byName)) letters.set(c.name[0], [...(letters.get(c.name[0]) ?? []), c]);
    return (
      <>
        <h2>Skorowidz miast</h2>
        <dl className="sub-full ci-az">
          {[...letters].map(([letter, list]) => (
            <div key={letter}>
              <dt>{letter}</dt>
              <dd>
                {list.map((c) => (
                  <Link key={c.slug} href={`/${c.slug}`} title={cityTitle(c.name)}>
                    {c.name} <small>{c.listings}</small>
                  </Link>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </>
    );
  }
  if (THEME === "budowlane") {
    return (
      <>
        <h2>Miasta w katalogu</h2>
        <div className="sub-full tablewrap ci-table">
          <table>
            <thead>
              <tr>
                <th>Miasto</th>
                <th>Województwo</th>
                <th className="num">{capitalize(nBiur(5).replace(/^[\d\s ]+/, ""))}</th>
              </tr>
            </thead>
            <tbody>
              {[...cities].sort(byName).map((c) => (
                <tr key={c.slug}>
                  <td>
                    <Link href={`/${c.slug}`} title={cityTitle(c.name)}>
                      {c.name}
                    </Link>
                  </td>
                  <td>{voivodeshipOf(c.name)}</td>
                  <td className="num">{c.listings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }
  if (THEME === "warsztaty") {
    // Od miast z największym wyborem, długość paska = liczba wpisów.
    const max = Math.max(1, ...cities.map((c) => c.listings));
    return (
      <>
        <h2>Od największego wyboru</h2>
        <ol className="sub-full ci-bars">
          {[...cities].sort((a, b) => b.listings - a.listings || byName(a, b)).map((c) => (
            <li key={c.slug}>
              <Link href={`/${c.slug}`} title={cityTitle(c.name)}>
                <b>{c.name}</b>
                <i aria-hidden="true">
                  <u style={{ width: `${Math.round((100 * c.listings) / max)}%` }} />
                </i>
                <span>{nBiur(c.listings)}</span>
              </Link>
            </li>
          ))}
        </ol>
      </>
    );
  }
  return groupByVoivodeship(cities).map((g) => (
    <section key={g.voivodeship}>
      <h2>{capitalize(g.voivodeship)}</h2>
      <CityList cities={g.cities} className="city-grid ci-group" />
    </section>
  ));
}
