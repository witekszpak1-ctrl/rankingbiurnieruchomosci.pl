import type { Metadata } from "next";
import Link from "next/link";

import { FirmImage } from "@/components/FirmImage";
import { RankingList } from "@/components/portale/listy";
import { OWN_LAYOUT } from "@/components/portale/Region";
import { TopThree } from "@/components/TopThree";
import { JsonLd, PublicShell } from "@/components/SiteChrome";
import { listAllPublished, type TopListing } from "@/lib/catalog";
import { inCity } from "@/lib/cities";
import { absoluteUrl, formatDate } from "@/lib/format";
import { nFirmUnits, plural } from "@/lib/plural";
import { capitalize, firmPhrase, nFirmPhrase, currentPortal } from "@/lib/portal";
import { unitForms } from "@/lib/unit";
import { cardRankingInput, rankListings, type RankingInput } from "@/lib/ranking";
import { breadcrumbLd, pageMetadata, websiteRef } from "@/lib/seo";

// Dane z bazy przy każdym wejściu (bez prerenderu w czasie budowania, kiedy baza jest niedostępna).
export const dynamic = "force-dynamic";

const u = unitForms();

/** Minimalna liczba biur, przy której ogólnopolskie zestawienie ma sens i może być indeksowane. */
const MIN_FOR_INDEX = 10;
const TOP = 50;

const toInput = (l: TopListing): RankingInput => cardRankingInput(l);

const citiesLabel = (n: number) => `${n} ${n === 1 ? "miasta" : "miast"}`;

export async function generateMetadata(): Promise<Metadata> {
  const all = await listAllPublished().catch(() => []);
  const cities = new Set(all.map((l) => l.citySlug)).size;
  const year = new Date().getFullYear();
  return pageMetadata({
    title: `Najlepsze ${firmPhrase("few")} w Polsce ${year} | Ranking ogólnopolski`,
    description: `Ogólnopolskie zestawienie ${nFirmPhrase(all.length)} z ${citiesLabel(cities)}, ocenianych według jednej jawnej metodologii: rejestr, staż, cennik, zakres usług, informacje dla klienta${currentPortal().features.offers ? " i oferty" : ""}.`,
    path: "/ranking",
    noindex: all.length < MIN_FOR_INDEX,
  });
}

export default async function NationalRankingPage() {
  const all = await listAllPublished();
  const ranked = rankListings(all, toInput).slice(0, TOP);
  const cities = [...new Map(all.map((l) => [l.citySlug, l.cityName])).entries()].sort((a, b) => a[1].localeCompare(b[1], "pl"));
  const year = new Date().getFullYear();
  const updated = new Date(Math.max(0, ...all.map((l) => (l.publishedAt ? new Date(l.publishedAt).getTime() : 0))));
  const confirmed = all.filter((l) => l.registryConfirmed).length;
  const withPrices = all.filter((l) => l.hasPublicPrices).length;
  const top = ranked.slice(0, 3);

  return (
    <PublicShell>
      <p className="crumbs">
        <Link href="/">Strona główna</Link> / Ranking ogólnopolski
      </p>
      <h1>
        Najlepsze {firmPhrase("few")} w Polsce {year}
      </h1>
      <p>
        Zestawienie obejmuje {nFirmPhrase(all.length)} z {citiesLabel(cities.length)}, ocenianych według tej samej{" "}
        <Link href="/metodologia">jawnej metodologii</Link>: potwierdzenie w rejestrze, staż, jawność cennika, zakres usług,
        informacje dla klienta
        {currentPortal().features.offers ? " i aktualne oferty" : ""}. {confirmed} z nich {plural(confirmed, "ma", "mają", "ma")}{" "}
        potwierdzenie w rejestrach publicznych, a {withPrices} {plural(withPrices, "publikuje", "publikują", "publikuje")} cennik.
        Pokazujemy {Math.min(TOP, ranked.length)}
        {` najwyżej ocenionych. ${u.cap(u.sg.nom)} wybiera się zwykle lokalnie, dlatego pełne porównanie znajdziesz na stronach miast. Dane zaktualizowaliśmy `}
        {formatDate(updated)}.
      </p>

      {!OWN_LAYOUT && top.length > 0 && (
        <TopThree
          firms={top.map((f) => ({
            key: f.listingId,
            href: `/${f.citySlug}/${f.slug}`,
            name: f.name,
            score: f.score,
            position: f.position,
            logoUrl: f.logoUrl,
            sub: f.cityName,
          }))}
        />
      )}
      {top.length > 0 && (
        <div className="answer">
          <strong>W skrócie</strong>
          <p>
            Najwyższe wyniki w całym katalogu mają{" "}
            {top.map((f, i) => (
              <span key={f.listingId}>
                {i > 0 && (i === top.length - 1 ? " i " : ", ")}
                <Link href={`/${f.citySlug}/${f.slug}`}>{f.name}</Link> {inCity(f.cityName)} ({f.score}/100)
              </span>
            ))}
            . To ocena według metodologii katalogu, a nie opinia o jakości obsługi.
          </p>
        </div>
      )}

      <h2>{`Ranking ${firmPhrase("many")} w Polsce`}</h2>
      {OWN_LAYOUT ? (
        <RankingList firms={ranked} />
      ) : (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th className="num">#</th>
                <th>{u.cap(u.sg.nom)}</th>
                <th>Miasto</th>
                <th>Wynik</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((row) => (
                <tr key={row.listingId}>
                  <td className="num">{row.position}</td>
                  <td>
                    <Link href={`/${row.citySlug}/${row.slug}`} className="firm-cell">
                      <FirmImage src={row.logoUrl} kind="logo" name={row.name} alt={`Logo ${row.name}`} size="sm" />
                      <span>{row.name}</span>
                    </Link>
                  </td>
                  <td>
                    <Link href={`/${row.citySlug}`}>{row.cityName}</Link>
                  </td>
                  <td>
                    <span className="bar-track" aria-hidden="true">
                      <span className="bar" style={{ width: `${row.score}%` }} />
                    </span>
                    {row.score}/100
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="note">
        Wynik liczymy według <Link href="/metodologia">publicznej metodologii</Link>. Płatność nie wpływa na pozycję.
      </p>

      <h2>{`Rankingi ${firmPhrase("many")} w miastach`}</h2>
      <ul className="city-grid">
        {cities.map(([slug, name]) => (
          <li key={slug}>
            <Link href={`/${slug}`} title={`${capitalize(firmPhrase("few"))} ${inCity(name)}`}>
              <b>{name}</b>
              <span>{nFirmUnits(all.filter((l) => l.citySlug === slug).length)}</span>
            </Link>
          </li>
        ))}
      </ul>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          url: absoluteUrl("/ranking"),
          name: `Najlepsze ${firmPhrase("few")} w Polsce ${year}`,
          inLanguage: "pl-PL",
          dateModified: updated.toISOString(),
          isPartOf: websiteRef(),
          mainEntity: {
            "@type": "ItemList",
            itemListOrder: "https://schema.org/ItemListOrderDescending",
            numberOfItems: ranked.length,
            itemListElement: ranked.map((r) => ({
              "@type": "ListItem",
              position: r.position,
              name: r.name,
              url: absoluteUrl(`/${r.citySlug}/${r.slug}`),
            })),
          },
        }}
      />
      <JsonLd
        data={breadcrumbLd([
          { name: "Strona główna", path: "/" },
          { name: "Ranking ogólnopolski", path: "/ranking" },
        ])}
      />
    </PublicShell>
  );
}
