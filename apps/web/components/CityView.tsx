import type { Metadata } from "next";
import Link from "next/link";

import { CompareBar, CompareToggle } from "@/components/Compare";
import { FirmImage } from "@/components/FirmImage";
import { StarsMini } from "@/components/Stars";
import { Photo } from "@/components/portale/Photo";
import { OWN_LAYOUT, Region } from "@/components/portale/Region";
import { arrange, cityTree, type CityPart } from "@/components/portale/uklad";
import { TopThree } from "@/components/TopThree";
import { notFound } from "next/navigation";

import { JsonLd, PublicShell } from "@/components/SiteChrome";
import { unstable_cache } from "next/cache";
import {
  cityCommissionStats,
  commissionReport,
  cityPriceExamples,
  cityServices,
  getCity,
  listCities,
  listCityListings,
  type ListingCard,
} from "@/lib/catalog";
import { inCity } from "@/lib/cities";
import {
  brandServiceGroups,
  choosingGuide,
  cityFaq,
  cityH1,
  cityIntro,
  commissionSection,
  topThree,
  type CityData,
} from "@/lib/city-content";
import { absoluteUrl, formatDate, formatYear, shortText } from "@/lib/format";
import { nBiur, nBiurGen, nOpinii, plural } from "@/lib/plural";
import { cityMeta } from "@/lib/meta-texts";
import { breadcrumbLd, pageMetadata, websiteRef } from "@/lib/seo";
import { FILTERS, GOALS, PER_PAGE, viewHref, type Filter, type Goal, type View } from "@/lib/city-view";
import { cardRankingInput, CITY_RANKING_MIN, PRICE_STAT_MIN, rankListings, type RankingInput } from "@/lib/ranking";
import { BlogLinks } from "@/components/BlogLinks";
import { blogPairLinks, cityBlogLinks } from "@/lib/blog-links";
import { getBlogOverrides } from "@/lib/blog-overrides";
import { capitalize, currentPortal, firmPhrase, nFirmPhrase } from "@/lib/portal";
import { unitForms } from "@/lib/unit";

const portal = currentPortal();
const { features } = portal;
const u = unitForms(portal);
// Etykiety porównywarki liczymy na serwerze: komponent kliencki nie zna portalu.
const compareLabels = {
  param: u.pl.nom,
  maxTitle: `Możesz porównać najwyżej 3 ${u.pl.nom}`,
  barLabel: `Porównanie ${u.pl.gen}`,
  needMore: `Wybierz jeszcze co najmniej ${u.by("jedno", "jedną", "jeden")} ${u.sg.acc}`,
};

/** Dane krajowe do porównania w sekcji prowizji: jedno zapytanie na godzinę, nie przy każdej stronie miasta. */
const nationalCommission = unstable_cache(
  async () => {
    const r = await commissionReport();
    return { median: r.median, n: r.n, withPricesPct: r.firms > 0 ? Math.round((100 * r.withPrices) / r.firms) : null };
  },
  ["national-commission-v1"],
  { revalidate: 3600 },
);

const toInput = (l: ListingCard): RankingInput => cardRankingInput(l);

async function load(slug: string) {
  const city = await getCity(slug);
  if (!city) return null;
  const listings = await listCityListings(slug);
  if (listings.length === 0) return null;
  const [stats, prices, services, cities, report] = await Promise.all([
    cityCommissionStats(slug),
    cityPriceExamples(slug),
    cityServices(slug),
    listCities().catch(() => []),
    features.saleCommission ? nationalCommission().catch(() => null) : Promise.resolve(null),
  ]);
  const national = report ?? undefined;
  const ranked = listings.length >= CITY_RANKING_MIN ? rankListings(listings, toInput) : null;
  const updatedAt = new Date(Math.max(0, ...listings.map((l) => (l.publishedAt ? new Date(l.publishedAt).getTime() : 0))));
  return { city, listings, stats, ranked, updatedAt, prices, services, cities, national };
}

/** Metadane strony miasta dla danego widoku (domyślny: strona 1 bez filtrów; filtry i numer strony: trasa /widok/[city]). */
export async function cityMetadata(slug: string, view: View): Promise<Metadata> {
  const data = await load(slug);
  if (!data) return { title: "Nie znaleziono", robots: { index: false } };
  const year = new Date().getFullYear();
  const withPrices = data.listings.filter((l) => l.hasPublicPrices).length;
  const meta = cityMeta(data.city.name, year, data.listings.length, Boolean(data.ranked), withPrices);
  const filtered = Boolean(view.goal) || view.filters.length > 0;
  if (filtered) {
    // Widoki z filtrami: canonical na stronę miasta bez parametrów i bez indeksowania.
    return pageMetadata({ ...meta, path: `/${data.city.slug}`, noindex: true });
  }
  if (view.page > 1) {
    // Kolejne strony listy: własny canonical, dopuszczone do indeksowania (gdy miasto ma ranking).
    return pageMetadata({
      ...meta,
      title: `${meta.title} (strona ${view.page})`,
      path: viewHref(data.city.slug, view),
      noindex: !data.ranked,
    });
  }
  // Miasto poniżej progu rankingu to krótka lista: widoczna dla ludzi, ale bez indeksowania (cienka treść).
  return pageMetadata({ ...meta, path: `/${data.city.slug}`, noindex: !data.ranked });
}

/** Treść strony miasta. Widok (filtry, strona) przychodzi z wywołującego: strona ISR podaje widok domyślny. */
export async function CityView({ slug, view }: { slug: string; view: View }) {
  const data = await load(slug);
  if (!data) notFound();
  const { city, listings, stats, ranked, updatedAt, prices, services, cities, national } = data;
  const [pairLinks, blogOverrides] = features.blog
    ? await Promise.all([blogPairLinks().catch(() => []), getBlogOverrides()])
    : [[], {}];
  const blogLinks = await cityBlogLinks(
    city.slug,
    pairLinks,
    new Set(
      Object.entries(blogOverrides)
        .filter(([, o]) => o.hidden)
        .map(([k]) => k),
    ),
  );
  const withPrices = listings.filter((l) => l.hasPublicPrices).length;
  const rows = ranked ?? listings.map((l, i) => ({ ...l, position: i + 1, score: 0, breakdown: [] }));
  // Filtry: pozycje zostają z pełnego rankingu miasta, lista pokazuje tylko pasujące biura.
  const groups = brandServiceGroups(services);
  const goalGroup = view.goal ? GOALS[view.goal].group : null;
  const matching = rows.filter(
    (r) =>
      (!goalGroup || groups.get(r.brandId)?.has(goalGroup)) &&
      view.filters.every((f) => {
        if (f === "cennik") return r.hasPublicPrices;
        const { trait, group } = FILTERS[f];
        return trait ? Boolean(r.traits?.includes(trait)) : Boolean(groups.get(r.brandId)?.has(group ?? ""));
      }),
  );
  const pages = Math.max(1, Math.ceil(matching.length / PER_PAGE));
  if (view.page > pages) notFound();
  const pageRows = matching.slice((view.page - 1) * PER_PAGE, view.page * PER_PAGE);
  const filtered = Boolean(view.goal) || view.filters.length > 0;
  const firstView = view.page === 1 && !filtered;
  const year = new Date().getFullYear();
  const where = inCity(city.name);
  const content: CityData = {
    cityName: city.name,
    firms: rows.map((r) => ({
      name: r.name,
      slug: r.slug,
      score: r.score,
      position: r.position,
      registryConfirmed: r.registryConfirmed,
      hasPublicPrices: r.hasPublicPrices,
      offersCount: r.offersCount,
    })),
    ranked: Boolean(ranked),
    updatedAt,
    median: stats.median,
    medianN: stats.n,
    medianObservedAt: stats.observedAt,
    prices,
    services,
    national,
  };
  const medianText =
    features.saleCommission && stats.n >= PRICE_STAT_MIN && stats.median != null
      ? ` Mediana jawnej prowizji od sprzedaży wynosi ${stats.median.toLocaleString("pl-PL")}% (na podstawie ${nBiurGen(stats.n)}, ceny deklarowane przez firmy, wg ich stron z dnia ${formatDate(stats.observedAt)}).`
      : "";
  const confirmed = listings.filter((l) => l.registryConfirmed).length;
  const confirmedText =
    confirmed === listings.length
      ? "Wszystkie są potwierdzone w rejestrach publicznych."
      : `${confirmed} z nich ${plural(confirmed, `jest ${u.by("potwierdzone", "potwierdzona", "potwierdzony")}`, "są potwierdzone", "jest potwierdzonych")} w rejestrach publicznych.`;
  const summary = `Katalog zawiera ${nFirmPhrase(listings.length)} ${where}. ${confirmedText} ${withPrices} z nich ${plural(withPrices, "publikuje", "publikują", "publikuje")} na swojej stronie ceny usług.${medianText}`;
  const top = topThree(content);
  const commission = commissionSection(content);
  const guide = choosingGuide(content);
  const faq = cityFaq(content);
  const otherCities = cities.filter((c) => c.slug !== city.slug).slice(0, 8);

  // Bloki strony; w portalu biur nieruchomości stoją jeden pod drugim, w pozostałych układa je components/portale/uklad.tsx.
  const parts: Record<CityPart, React.ReactNode> = {
    head: (
      <Region name="cv-head">
        <p className="crumbs">
          <Link href="/">Strona główna</Link> / {city.name}
        </p>
        <h1>{cityH1(city.name, Boolean(ranked), year)}</h1>
        <p className="lead-text">{cityIntro(content)}</p>

        <div className="answer">
          <strong>W skrócie</strong>
          <p>{summary}</p>
        </div>

        {city.editorial && city.editorial.split(/\n\s*\n/).map((para, i) => <p key={i}>{para.trim()}</p>)}
      </Region>
    ),
    photo: OWN_LAYOUT ? (
      <div className="cv-photo">
        <Photo n={1} sizes="(max-width: 900px) 100vw, 50vw" priority />
      </div>
    ) : null,
    stats: (
      <Region name="cv-stats">
        <ul className="city-stats" aria-label={`${capitalize(firmPhrase("few"))} ${where} w liczbach`}>
          <li>
            <b>{listings.length}</b>
            <span>{plural(listings.length, u.sg.nom, u.pl.nom, u.pl.gen)} w katalogu</span>
          </li>
          <li>
            <b>{confirmed}</b>
            <span>
              {plural(confirmed, u.by("potwierdzone", "potwierdzona", "potwierdzony"), "potwierdzone", "potwierdzonych")} w
              rejestrze
            </span>
          </li>
          <li>
            <b>{withPrices}</b>
            <span>z jawnym cennikiem</span>
          </li>
          {features.saleCommission && stats.n >= PRICE_STAT_MIN && stats.median != null && (
            <li>
              <b>{stats.median.toLocaleString("pl-PL")}%</b>
              <span>mediana prowizji od sprzedaży ({nBiurGen(stats.n)})</span>
            </li>
          )}
        </ul>
      </Region>
    ),
    top:
      firstView && top.length > 0 ? (
        <Region name="cv-top">
          <h2>{`Najlepsze ${firmPhrase("few")} ${where}`}</h2>
          <TopThree
            firms={top.map((f) => ({
              key: f.slug ?? f.name,
              href: f.slug ? `/${city.slug}/${f.slug}` : null,
              name: f.name,
              score: f.score,
              position: f.position,
              logoUrl: rows.find((r) => r.slug === f.slug)?.logoUrl ?? null,
            }))}
          />
          <p className="note">
            Najwyższe wyniki w rankingu {where} mają{" "}
            {top.map((f, i) => (
              <span key={f.slug ?? f.name}>
                {i > 0 && (i === top.length - 1 ? " i " : ", ")}
                {f.slug ? <Link href={`/${city.slug}/${f.slug}`}>{f.name}</Link> : f.name} ({f.score}/100)
              </span>
            ))}
            . To wynik według <Link href="/metodologia">jawnej metodologii katalogu</Link>, opartej m.in. na potwierdzeniu w
            rejestrze, stażu, jawności cennika, zakresie usług{features.offers ? " i aktualnych ofertach" : ""}, a nie ocena
            jakości obsługi.
          </p>
        </Region>
      ) : null,
    listHead: (
      <h2 id="lista">
        {ranked ? `Porównanie ${firmPhrase("many")} ${where}` : `Lista ${firmPhrase("many")} ${where} (alfabetycznie)`}
      </h2>
    ),
    filters: (
      <Region name="cv-filters">
        {features.goals && (
          <nav aria-label="Czego szukasz">
            <ul className="chips">
              <li>
                <a
                  href={viewHref(city.slug, { page: 1, goal: null, filters: view.filters }) + "#lista"}
                  aria-current={view.goal === null}
                >
                  {`Wszystkie ${u.pl.nom}`}
                </a>
              </li>
              {(Object.keys(GOALS) as Goal[]).map((g) => (
                <li key={g}>
                  <a
                    href={viewHref(city.slug, { page: 1, goal: g, filters: view.filters }) + "#lista"}
                    aria-current={view.goal === g}
                  >
                    {GOALS[g].label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <nav aria-label="Filtry">
          <ul className="chips">
            {(Object.keys(FILTERS) as Filter[]).map((f) => {
              const on = view.filters.includes(f);
              const next = on ? view.filters.filter((x) => x !== f) : [...view.filters, f];
              return (
                <li key={f}>
                  <a href={viewHref(city.slug, { page: 1, goal: view.goal, filters: next }) + "#lista"} aria-current={on}>
                    {on ? "✓ " : ""}
                    {FILTERS[f].label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </Region>
    ),
    results: (
      <Region name="cv-results">
        {filtered && (
          <p className="note">
            {`Pasujące ${u.pl.nom}: `}
            {matching.length} z {nBiurGen(listings.length)}
            {`. Filtry działają na usługach, cenach i informacjach, które ${u.pl.nom} podają na swoich stronach.`}
          </p>
        )}
        {!ranked && (
          <p className="note">
            Ranking publikujemy od {CITY_RANKING_MIN}
            {` ${u.pl.gen} w mieście, żeby pozycje miały sens. Do tego czasu pokazujemy listę.`}
          </p>
        )}
        {pageRows.length === 0 ? (
          <p>
            {`${u.none} ${u.sg.nom} ${where} nie spełnia tych warunków.`}{" "}
            <a href={viewHref(city.slug, { page: 1, goal: null, filters: [] }) + "#lista"}>{`Pokaż wszystkie ${u.pl.acc}`}</a>.
          </p>
        ) : (
          <ol className="firm-list" aria-label={`${capitalize(firmPhrase("few"))} ${where}`}>
            {pageRows.map((row) => {
              const href = `/${city.slug}/${row.slug}`;
              const since = row.registryConfirmed && row.startDate ? formatYear(row.startDate) : null;

              return (
                <li
                  key={row.listingId}
                  className="firm-card"
                  style={OWN_LAYOUT ? { ["--score" as string]: row.score } : undefined}
                >
                  <div className="fc-thumb">
                    <FirmImage src={row.logoUrl} kind="logo" name={row.name} alt={`Logo ${row.name}`} size="md" />
                    {ranked && <span className="fc-pos">{row.position}.</span>}
                    {row.offersCount > 0 && (
                      <span className="fc-count">
                        {row.offersCount} {plural(row.offersCount, "oferta", "oferty", "ofert")}
                      </span>
                    )}
                  </div>
                  <div className="fc-mid">
                    <h3>
                      <Link className="fc-name" href={href}>
                        {row.name}
                      </Link>
                    </h3>
                    {row.googleRating != null && row.googleCount ? (
                      <p className="fc-rating">
                        <StarsMini value={row.googleRating} />
                        <b>{row.googleRating.toFixed(1).replace(".", ",")}</b>
                        <span>{nOpinii(row.googleCount)} w Google</span>
                      </p>
                    ) : null}
                    {row.host && <p className="fc-meta">{row.host}</p>}
                    <ul className="fc-chips">
                      {row.registryConfirmed ? (
                        <li className="ok">✓ W rejestrze{since ? ` od ${since}` : ""}</li>
                      ) : (
                        <li>Bez potwierdzenia w rejestrze</li>
                      )}
                      {row.hasPublicPrices && <li className="y">Jawny cennik</li>}
                      {portal.traits
                        .filter((t) => row.traits?.includes(t.key))
                        .slice(0, 3)
                        .map((t) => (
                          <li key={t.key}>{t.label}</li>
                        ))}
                      {row.offersCount > 0 && (
                        <li className="fc-mobile-only">
                          {row.offersCount} {plural(row.offersCount, "oferta", "oferty", "ofert")}
                        </li>
                      )}
                      {row.servicesCount > 0 && (
                        <li>
                          {row.servicesCount} {plural(row.servicesCount, "usługa", "usługi", "usług")}
                        </li>
                      )}
                    </ul>
                    {row.description && <p className="fc-desc">{shortText(row.description, 150)}</p>}
                  </div>
                  <div className="fc-side">
                    {ranked ? (
                      <div className="fc-score">
                        <b>{row.score}</b>
                        <span>/100</span>
                        <small>wynik w rankingu</small>
                      </div>
                    ) : null}
                    <span className="fc-see" aria-hidden="true">
                      {`Zobacz ${u.sg.acc} `}
                      <span className="arr">→</span>
                    </span>
                    <CompareToggle id={row.listingId} name={row.name} maxTitle={compareLabels.maxTitle} />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {pages > 1 && (
          <nav className="pager" aria-label={`Strony listy ${u.pl.gen}`}>
            {view.page > 1 && (
              <Link href={viewHref(city.slug, { ...view, page: view.page - 1 })} rel="prev">
                Poprzednia
              </Link>
            )}
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) =>
              n === view.page ? (
                <span key={n} aria-current="page">
                  {n}
                </span>
              ) : (
                <Link key={n} href={viewHref(city.slug, { ...view, page: n })}>
                  {n}
                </Link>
              ),
            )}
            {view.page < pages && (
              <Link href={viewHref(city.slug, { ...view, page: view.page + 1 })} rel="next">
                Następna
              </Link>
            )}
          </nav>
        )}
        <CompareBar param={compareLabels.param} label={compareLabels.barLabel} needMore={compareLabels.needMore} />
        <p className="note">
          Wynik liczymy według <Link href="/metodologia">publicznej metodologii</Link>. Płatność nie wpływa na pozycję. Dane
          aktualne na dzień {formatDate(updatedAt)}.
        </p>
      </Region>
    ),
    price: firstView ? (
      <Region name="cv-price">
        <h2>{portal.texts.city.priceHeading(where)}</h2>
        <p>{commission.summary}</p>
        {commission.examples.length > 0 && (
          <ul className="plain">
            {commission.examples.map((e) => (
              <li key={e.firmSlug}>
                <Link href={`/${city.slug}/${e.firmSlug}`}>{e.firmName}</Link>: {e.service}, {e.value}
              </li>
            ))}
          </ul>
        )}
        <p className="note">{commission.note}</p>
        {features.reports && (
          <p>
            Porównanie z innymi miastami: raport{" "}
            <Link href="/raporty/prowizje-biur-nieruchomosci-2026">Prowizje biur nieruchomości 2026</Link>. Jak czytać stawki:{" "}
            <Link href="/poradnik/ile-bierze-biuro-nieruchomosci">ile bierze biuro nieruchomości</Link>.
          </p>
        )}
      </Region>
    ) : null,
    guide: firstView ? (
      <Region name="cv-guide">
        <h2>{`Jak wybrać ${portal.terms.phrase.accOne} ${where}?`}</h2>
        {guide.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
        {features.reports && (
          <p>
            Lista kontrolna przed podpisaniem umowy:{" "}
            <Link href="/poradnik/jak-sprawdzic-biuro-nieruchomosci">jak sprawdzić biuro nieruchomości</Link>.
          </p>
        )}
      </Region>
    ) : null,
    faq: firstView ? (
      <Region name="cv-faq">
        <h2>Najczęściej zadawane pytania</h2>
        <div className="faq">
          {faq.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>

        {features.blog && <BlogLinks title={`Porównania i dane o ${u.pl.loc} ${where}`} items={blogLinks} />}
      </Region>
    ) : null,
    other:
      otherCities.length > 0 ? (
        <Region name="cv-other">
          <h2>{`${capitalize(firmPhrase("few"))} w innych miastach`}</h2>
          <ul className="city-grid">
            {otherCities.map((c) => (
              <li key={c.slug}>
                <Link href={`/${c.slug}`} title={`${capitalize(firmPhrase("few"))} ${inCity(c.name)}`}>
                  <b>{c.name}</b>
                  <span>{nBiur(c.listings)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p>
            <Link href="/miasta">Wszystkie miasta według województw</Link>
          </p>
        </Region>
      ) : null,
  };

  return (
    <PublicShell wide={OWN_LAYOUT}>
      {OWN_LAYOUT ? (
        <div className="wrap cv">{arrange(cityTree(), parts)}</div>
      ) : (
        <>
          {parts.head}
          {parts.stats}
          {parts.top}
          {parts.listHead}
          {parts.filters}
          {parts.results}
          {parts.price}
          {parts.guide}
          {parts.faq}
          {parts.other}
        </>
      )}

      {firstView && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }}
        />
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${absoluteUrl(`/${city.slug}`)}#strona`,
          url: absoluteUrl(`/${city.slug}`),
          name: `${capitalize(firmPhrase("few"))} ${city.name}`,
          inLanguage: "pl-PL",
          dateModified: updatedAt.toISOString(),
          isPartOf: websiteRef(),
          mainEntity: {
            "@type": "ItemList",
            name: ranked ? `Ranking ${firmPhrase("many")} ${city.name}` : `${capitalize(firmPhrase("few"))} ${city.name}`,
            itemListOrder: ranked ? "https://schema.org/ItemListOrderDescending" : "https://schema.org/ItemListOrderAscending",
            numberOfItems: listings.length,
            itemListElement: pageRows.map((row) => ({
              "@type": "ListItem",
              position: row.position,
              name: row.name,
              url: absoluteUrl(`/${city.slug}/${row.slug}`),
            })),
          },
        }}
      />
      <JsonLd
        data={breadcrumbLd([
          { name: "Strona główna", path: "/" },
          { name: `${capitalize(firmPhrase("few"))} ${city.name}`, path: `/${city.slug}` },
        ])}
      />
    </PublicShell>
  );
}
