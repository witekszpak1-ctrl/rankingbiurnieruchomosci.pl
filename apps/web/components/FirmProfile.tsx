import Link from "next/link";

import { OWN_LAYOUT } from "@/components/portale/Region";
import { FirmImage } from "@/components/FirmImage";
import { AwardBox } from "@/components/AwardBox";
import { LeadForm } from "@/components/LeadForm";
import { ProfileStickyCta } from "@/components/ProfileStickyCta";
import { ShowPhone } from "@/components/ShowPhone";
import { TrackEvent } from "@/components/TrackEvent";
import { Stars } from "@/components/Stars";
import { JsonLd, PublicShell } from "@/components/SiteChrome";
import { AWARD } from "@/lib/awards";
import { listCityListings, type ListingCard, type ListingDetail } from "@/lib/catalog";
import { inCity } from "@/lib/cities";
import { optimizedImage, responsiveSrcSet } from "@/lib/images";
import { absoluteUrl, formatDate, formatOfferPrice, formatPhone, formatPrice } from "@/lib/format";
import { nLat, nOpinii, OFFERS_SAMPLE_MAX, offersLabel, plural } from "@/lib/plural";
import { isShownOnFirmPage, priceBasis } from "@/lib/prices";
import { firmFaq } from "@/lib/firm-faq";
import { BlogLinks } from "@/components/BlogLinks";
import { blogPairLinks, firmBlogLinks } from "@/lib/blog-links";
import { getBlogOverrides } from "@/lib/blog-overrides";
import { breadcrumbLd, postalAddressLd, websiteRef } from "@/lib/seo";
import { cardRankingInput as rankingInput, CITY_RANKING_MIN, PARAMETERS, rankListings, scoreListing, weightShare } from "@/lib/ranking";

export { rankingInput };
import { capitalize, currentPortal, firmPhrase } from "@/lib/portal";
import { unitForms } from "@/lib/unit";

import { AuditBox } from "@/components/AuditBox";
import { PremiumSections } from "@/components/PremiumSections";
import { auditUrl } from "@/lib/audit-link";
import type { Premium } from "@/lib/premium";

const portal = currentPortal();
const u = unitForms(portal);
const { features } = portal;

const pts = (n: number) => n.toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 3-5 biur z tego samego miasta o najbliższym wyniku w rankingu (sąsiedzi na liście). */
function similarFirms<T extends { listingId: string; position: number; name: string; slug: string | null; score: number }>(id: string, ranked: T[]): T[] {
  const index = ranked.findIndex((r) => r.listingId === id);
  if (index < 0) return ranked.slice(0, 4);
  return ranked
    .filter((r) => r.listingId !== id)
    .sort((a, b) => Math.abs(a.position - ranked[index].position) - Math.abs(b.position - ranked[index].position))
    .slice(0, 4)
    .sort((a, b) => a.position - b.position);
}

function newest(dates: Date[]): Date {
  return new Date(Math.max(...dates.map((d) => new Date(d).getTime())));
}

function yearsSince(date: Date | null): number | null {
  if (!date) return null;
  const years = Math.floor((Date.now() - new Date(date).getTime()) / (365.25 * 24 * 3600 * 1000));
  return years >= 1 ? years : null;
}

function yearsLabel(n: number): string {
  return `${nLat(n)} w rejestrze`;
}

const SOCIAL: Record<string, { label: string; path: string }> = {
  facebook: { label: "Facebook", path: "M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v6h4v-6h3l1-4h-4V8z" },
  instagram: {
    label: "Instagram",
    path: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5h.01",
  },
  linkedin: { label: "LinkedIn", path: "M4 9h4v11H4zM6 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm4 6h4v2c.6-1.2 2-2.2 4-2.2 3 0 4 2 4 5V20h-4v-5c0-1.5-.5-2.5-2-2.5S14 13.5 14 15v5h-4z" },
  youtube: { label: "YouTube", path: "M3 8c0-2 1-3 3-3h12c2 0 3 1 3 3v8c0 2-1 3-3 3H6c-2 0-3-1-3-3zm7 1v6l5-3z" },
  tiktok: { label: "TikTok", path: "M14 3v11a3 3 0 1 1-3-3V8a6 6 0 1 0 6 6V8c1 1 2.5 1.5 4 1.5v-3C19 6.5 17 5 16.5 3z" },
  x: { label: "X", path: "M4 4l16 16M20 4L4 20" },
};

/**
 * Profil firmy: wspólny komponent strony /[city]/[firm] (ISR, tylko warstwa "published") i podglądu /podglad/[token]
 * (szkic Premium). Wynik w rankingu liczy się wyłącznie z danych zweryfikowanych: `premium` nie trafia do punktacji.
 */
export async function FirmProfile({ listing, premium = null, preview = false }: { listing: ListingDetail; premium?: Premium | null; preview?: boolean }) {
  const visiblePrices = listing.prices.filter(isShownOnFirmPage);
  const details = listing.details;
  const found = new Set(details?.features.map((x) => x.key) ?? []);
  const traits = portal.traits.filter((t) => found.has(t.key));
  // Pozycje z cennika firmy pokazujemy tylko, gdy nie mamy cen sprawdzonych przy opisie.
  const siteRows = visiblePrices.length === 0 ? (details?.priceRows ?? []) : [];
  const { breakdown, score } = scoreListing(rankingInput(listing));
  const cityListings = await listCityListings(listing.citySlug).catch(() => []);
  const cityRanked = cityListings.length >= CITY_RANKING_MIN ? rankListings(cityListings, rankingInput) : null;
  const position = cityRanked?.find((r) => r.listingId === listing.listingId)?.position ?? null;
  const similar = similarFirms(listing.listingId, cityRanked ?? cityListings.map((l, i) => ({ ...l, position: i + 1, score: 0, breakdown: [] })));
  const where = inCity(listing.cityName);
  const [pairLinks, blogOverrides] = features.blog
    ? await Promise.all([blogPairLinks().catch(() => []), getBlogOverrides()])
    : [[], {}];
  const hiddenPosts = new Set(Object.entries(blogOverrides).filter(([, o]) => o.hidden).map(([k]) => k));
  const blogLinks = firmBlogLinks(
    {
      slug: listing.slug,
      citySlug: listing.citySlug,
      hasPublicPrices: listing.hasPublicPrices,
      services: listing.services,
      googleRating: listing.googleRating,
      googleCount: listing.googleCount,
      registryYears: listing.registryConfirmed ? yearsSince(listing.startDate) : null,
      citiesCount: listing.cities.length,
    },
    pairLinks,
    hiddenPosts,
  );
  const faq = firmFaq({
    name: listing.name,
    cityName: listing.cityName,
    address: listing.address,
    phone: listing.phone,
    services: listing.services,
    prices: visiblePrices,
    priceRows: siteRows,
    priceUrl: details?.priceUrl ?? null,
    registryConfirmed: listing.registryConfirmed,
    registryYears: listing.registryConfirmed ? yearsSince(listing.startDate) : null,
    offersCount: listing.offersCount,
    score,
    position,
    cityCount: cityRanked?.length ?? null,
  });
  const intro = [
    `${listing.name} to ${firmPhrase("one")} ${where}${listing.registryConfirmed ? `, ${u.by("potwierdzone", "potwierdzona", "potwierdzony")} w rejestrze publicznym` : ""}.`,
    position && cityRanked
      ? `W rankingu ${u.pl.gen} ${where} zajmuje ${position}. miejsce na ${cityRanked.length} z wynikiem ${score}/100.`
      : `Wynik w rankingu: ${score}/100.`,
    listing.servicesCount > 0 ? `Na swojej stronie wymienia ${listing.servicesCount} ${plural(listing.servicesCount, "usługę", "usługi", "usług")}${listing.hasPublicPrices ? " i publikuje ceny" : ""}.` : null,
  ]
    .filter(Boolean)
    .join(" ");
  const years = yearsSince(listing.startDate);
  const path = `/${listing.citySlug}/${listing.slug}`;
  // Przycisk audytu GeoTrace: tylko gdy NEXT_PUBLIC_GEO_AUDIT_URL jest ustawione przy budowaniu i firma ma domenę.
  const audit = preview ? null : auditUrl(listing.host, listing.citySlug, listing.slug);
  // FAQ od firmy trafia do danych strukturalnych tylko z opublikowanej warstwy (szkic z podglądu nie).
  const premiumFaq = premium && premium.status === "published" ? premium.content.faq : [];

  // Zdjęcie i nagłówek: w portalu biur nieruchomości nagłówek stoi w kolumnie treści, w pozostałych portalach razem ze
  // zdjęciem nad obiema kolumnami (układ ustala app/portale/<portal>.css).
  const cover = (
    <div className="profile-cover">
      {listing.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={optimizedImage(listing.coverUrl, 1200)}
          srcSet={responsiveSrcSet(listing.coverUrl, [640, 960, 1200, 1800])}
          sizes="(max-width: 1180px) 100vw, 1140px"
          width={1200}
          height={240}
          alt={`Zdjęcie ze strony ${u.sg.gen} ${listing.name}`}
          referrerPolicy="no-referrer"
          fetchPriority="high"
          decoding="async"
        />
      ) : (
        <span className="cover-pattern" aria-hidden="true" />
      )}
    </div>
  );
  const head = (
    <>
      <div className="profile-avatar">
        <FirmImage src={listing.logoUrl} kind="logo" name={listing.name} size="lg" alt={`Logo ${u.sg.gen} ${listing.name}`} />
      </div>
      <nav className="crumbs" aria-label="Okruszki">
        <Link href="/">Strona główna</Link>
        <span>›</span>
        <Link href={`/${listing.citySlug}`}>{capitalize(firmPhrase("few"))} {listing.cityName}</Link>
        <span>›</span>
        <span>{listing.name}</span>
      </nav>
      <h1 className="profile-name">{listing.name}</h1>
      {!preview && (
        <TrackEvent
          name="ViewContent"
          params={{ content_name: listing.name, content_category: listing.cityName, content_type: portal.schema.trackingContentType }}
        />
      )}
      <p className="profile-intro">{intro}</p>
      {listing.googleRating && listing.googleCount ? (
        <div className="profile-rating">
          <Stars value={listing.googleRating} />
          <b>{listing.googleRating.toFixed(1)}</b>
          <a href="#opinie">({nOpinii(listing.googleCount)} w Google)</a>
        </div>
      ) : null}
      <div className="profile-score">
        <span className="score-pill">{score}/100</span>
        <span>
          wynik w rankingu <Link href={`/${listing.citySlug}`}>{firmPhrase("many")} {where}</Link>
          {position && cityRanked ? ` (${position}. miejsce na ${cityRanked.length})` : ""}
        </span>
      </div>
      <ul className="chips">
        {years && <li>{yearsLabel(years)}</li>}
        <li>{listing.cityName}</li>
        {listing.offersCount > 0 && <li>{offersLabel(listing.offersCount)}</li>}
        {listing.hasPublicPrices && <li className="ok">jawny cennik</li>}
        {listing.registryConfirmed ? (
          <li className="ok">potwierdzona w rejestrze</li>
        ) : (
          <li title={`Strona ${u.sg.gen} nie podaje NIP albo dane nie zgadzają się z rejestrem. Firma jest w katalogu, ale niżej w rankingu.`}>
            bez potwierdzenia w rejestrze
          </li>
        )}
        {listing.websiteUrl && (
          <li>
            <a
              href={listing.websiteUrl}
              rel="noopener nofollow"
              target="_blank"
              data-track="WebsiteClick"
              data-track-content-name={listing.name}
            >
              {listing.host}
            </a>
          </li>
        )}
      </ul>
      <div className="profile-actions">
        {listing.phone && <ShowPhone phone={listing.phone} label={formatPhone(listing.phone)} />}
        <a className="btn-green" href="#zapytanie">
          {portal.texts.leadCta}
        </a>
      </div>
      {features.awards && position && cityRanked && position <= AWARD.top ? (
        <AwardBox listingId={listing.listingId} place={position} cityName={listing.cityName} profilePath={path} />
      ) : null}
    </>
  );

  return (
    <PublicShell wide>
      <div className="wrap profile">
        {preview && (
          <p className="note preview-banner" role="status">
            Podgląd szkicu: tak profil wyglądałby po publikacji. Strona nie jest publiczna ani indeksowana.
          </p>
        )}
        {OWN_LAYOUT ? (
          <div className="profile-hero">
            {cover}
            <div className="profile-head">{head}</div>
          </div>
        ) : (
          cover
        )}
        <div className="profile-grid">
          <div className="profile-main">
            {OWN_LAYOUT ? null : head}

            {listing.description && (
              <section className="profile-section">
                <h2>{`O ${u.sg.loc}`}</h2>
                <p className="profile-about">{listing.description}</p>
                <p className="note">
                  {listing.registryConfirmed
                    ? `Opis przygotowaliśmy na podstawie strony ${u.sg.gen} i rejestrów publicznych.`
                    : `Opis przygotowaliśmy na podstawie strony ${u.sg.gen}. Nie udało się jeszcze potwierdzić firmy w rejestrach publicznych.`}
                </p>
              </section>
            )}

            {listing.googleRating !== null && (listing.googleCount ?? 0) > 0 && (
              <section className="profile-section" id="opinie">
                <div className="reviews-head">
                  <h2>Opinie klientów</h2>
                  <span className="reviews-summary">
                    <Stars value={listing.googleRating} size={16} /> {listing.googleRating.toFixed(1)} · {nOpinii(listing.googleCount ?? 0)} w Google
                  </span>
                </div>
                <p className="note">
                  {`Średnia ocena i liczba opinii z profilu ${u.sg.gen} w Mapach Google.`}{" "}
                  {listing.google?.mapsUrl && (
                    <a href={listing.google.mapsUrl} target="_blank" rel="noopener nofollow">
                      Przeczytaj opinie w Google Maps
                    </a>
                  )}
                </p>
              </section>
            )}

            {listing.services.length > 0 && (
              <section className="profile-section">
                <h2>Usługi</h2>
                <ul className="service-chips">
                  {listing.services.map((service) => (
                    <li key={service}>{service}</li>
                  ))}
                </ul>
              </section>
            )}

            {features.offers && listing.offers.length > 0 && (
              <section className="profile-section">
                <h2>Aktualne oferty</h2>
                <ul className="offer-rows">
                  {listing.offers.map((offer) => {
                    const price = formatOfferPrice(offer.priceAmount, offer.priceCurrency, offer.pricePeriod);
                    return (
                      <li key={offer.url}>
                        <span className="offer-thumb" aria-hidden="true">
                          <svg viewBox="0 0 24 24">
                            <path d="M3 11 12 4l9 7" />
                            <path d="M5 10v10h14V10" />
                            <path d="M10 20v-5h4v5" />
                          </svg>
                        </span>
                        <span className="offer-info">
                          <b>{offer.title}</b>
                          <span>oferta biura {listing.name}</span>
                        </span>
                        <span className={price ? "offer-price" : "offer-price none"}>{price ?? "cena na stronie biura"}</span>
                        <a
                          className="offer-go"
                          href={offer.url}
                          rel="noopener nofollow"
                          target="_blank"
                          data-track="OfferClick"
                          data-track-content-name={offer.title.slice(0, 120)}
                        >
                          Zobacz ofertę
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M7 17 17 7M9 7h8v8" />
                          </svg>
                        </a>
                      </li>
                    );
                  })}
                </ul>
                <p className="note">
                  {listing.offers.length >= OFFERS_SAMPLE_MAX ? "Najnowsze oferty" : "Oferty"} ze strony biura (robot pobiera
                  najwyżej {OFFERS_SAMPLE_MAX} najnowszych ogłoszeń, biuro może mieć ich więcej)
                  {listing.offersSourceUrl && (
                    <>
                      {" "}
                      (
                      <a href={listing.offersSourceUrl} rel="noopener nofollow" target="_blank">
                        wszystkie oferty
                      </a>
                      )
                    </>
                  )}
                  , sprawdzone {formatDate(newest(listing.offers.map((o) => o.lastSeenAt)))}. Cenę i dostępność potwierdź
                  w biurze.
                </p>
              </section>
            )}

            {traits.length > 0 && details && (
              <section className="profile-section" id="informacje">
                <h2>{`Co ${u.sg.nom} podaje na swojej stronie`}</h2>
                <ul className="service-chips">
                  {traits.map((t) => (
                    <li key={t.key}>{`✓ ${t.label}`}</li>
                  ))}
                </ul>
                <p className="note">
                  {`Odczytane automatycznie ze strony ${u.sg.gen}, sprawdzone ${formatDate(details.checkedAt)}. Warunki potwierdź przed zamówieniem.`}
                </p>
              </section>
            )}

            <section className="profile-section">
              <h2>{portal.texts.priceSectionHeading}</h2>
              {visiblePrices.length > 0 ? (
                <>
                  <div className="price-boxes">
                    {visiblePrices.map((price) => (
                      <div key={`${price.service}-${price.sourceUrl}`} className="price-box">
                        <span>
                          {price.service}
                          {priceBasis(price) ? ` (${priceBasis(price)})` : ""}
                        </span>
                        <b>{formatPrice(price)}</b>
                      </div>
                    ))}
                  </div>
                  <p className="note">
                    {`Ceny deklarowane przez ${u.sg.acc} na ${u.his} stronie, sprawdzone`}{" "}
                    {formatDate(newest(visiblePrices.map((p) => p.observedAt)))}. Mogły się zmienić.
                  </p>
                </>
              ) : siteRows.length > 0 && details ? (
                <>
                  <div className="price-boxes">
                    {siteRows.map((row) => (
                      <div key={`${row.label}-${row.price}`} className="price-box">
                        <span>{row.label}</span>
                        <b>{row.price}</b>
                      </div>
                    ))}
                  </div>
                  <p className="note">
                    {`Pozycje przepisane z cennika na stronie ${u.sg.gen}, sprawdzone ${formatDate(details.checkedAt)}. Mogły się zmienić.`}
                  </p>
                </>
              ) : details?.priceUrl ? (
                <p>{`${u.Sg.nom} publikuje cennik na swojej stronie.`}</p>
              ) : (
                <p>{`${u.Sg.nom} nie publikuje cen na swojej stronie i ustala je indywidualnie.`}</p>
              )}
              {details?.priceUrl && (
                <p>
                  <a href={details.priceUrl} rel="noopener nofollow" target="_blank">
                    {`Zobacz cały cennik na stronie ${u.sg.gen}`}
                  </a>
                </p>
              )}
            </section>

            <section className="profile-section">
              <h2>Dane kontaktowe</h2>
              <div className="info-grid">
                {listing.address && (
                  <div>
                    <span>Adres</span>
                    <b>{listing.address}</b>
                  </div>
                )}
                {listing.cities.length > 1 && (
                  <div>
                    <span>Działa w miastach</span>
                    <b>
                      {listing.cities.map((c, i) => (
                        <span key={c.path}>
                          {i > 0 && ", "}
                          {c.path === `/${listing.citySlug}/${listing.slug}` ? c.name : <Link href={c.path}>{c.name}</Link>}
                        </span>
                      ))}
                    </b>
                  </div>
                )}
                {listing.phone && (
                  <div>
                    <span>Telefon</span>
                    <b>
                      <a href={`tel:${listing.phone}`}>{formatPhone(listing.phone)}</a>
                    </b>
                  </div>
                )}
                {listing.websiteUrl && (
                  <div>
                    <span>Strona internetowa</span>
                    <b>
                      <a href={listing.websiteUrl} rel="noopener nofollow" target="_blank">
                        {listing.host}
                      </a>
                    </b>
                  </div>
                )}
                {listing.legalForm && (
                  <div>
                    <span>Forma prawna</span>
                    <b>{listing.legalForm.toLowerCase()}</b>
                  </div>
                )}
              </div>
              {listing.socials.length > 0 && (
                <>
                  <h3 className="mini-head">{`${u.Sg.nom} w mediach społecznościowych`}</h3>
                  <ul className="social-row">
                    {listing.socials.map((s) => {
                      const meta = SOCIAL[s.network];
                      return (
                        <li key={s.url}>
                          <a href={s.url} target="_blank" rel="noopener nofollow" aria-label={meta?.label ?? s.network}>
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d={meta?.path ?? "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"} />
                            </svg>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </section>

            {premium && <PremiumSections premium={premium} firmName={listing.name} />}

            <section className="profile-section">
              <h2>Wynik w rankingu: {score}/100</h2>
              <p className="note">
                {`Wynik w rankingu mierzy, jak kompletne i sprawdzalne są dane ${u.sg.gen} (rejestr, cennik, usługi, informacje dla klienta`}{features.offers ? ", oferty" : ""}).
                {listing.googleRating && listing.googleCount
                  ? ` Ocena w Google (${listing.googleRating.toFixed(1)}, ${nOpinii(listing.googleCount)}) to opinie klientów i wchodzi do wyniku tylko jako jeden z parametrów, więc to dwie różne miary.`
                  : ` Opinie klientów w Google, gdy ${u.sg.nom} ma tam profil, są jednym z parametrów wyniku.`}
              </p>
              <div className="score-rows">
                {breakdown.map((item) => (
                  <div key={item.key} className="score-row">
                    <span>{item.label}</span>
                    <span className="score-track" aria-hidden="true">
                      <span style={{ width: `${Math.round(item.value * 100)}%` }} />
                    </span>
                    <b>{Math.round(item.value * 100)}%</b>
                  </div>
                ))}
              </div>
              <details className="score-how">
                <summary>Skąd ten wynik</summary>
                <ul className="plain">
                  {breakdown.map((item) => (
                    <li key={item.key}>
                      {item.label}: {Math.round(item.value * 100)}% z {pts(weightShare(item.weight))} pkt ={" "}
                      {pts(item.value * weightShare(item.weight))} pkt
                    </li>
                  ))}
                  {PARAMETERS.filter((p) => !breakdown.some((b) => b.key === p.key)).map((p) => (
                    <li key={p.key}>
                      {p.label}: brak danych, parametr pominięty (nie obniża wyniku)
                    </li>
                  ))}
                </ul>
                <p className="note">
                  {`Wynik to zdobyte punkty podzielone przez punkty możliwe do zdobycia z uwzględnionych parametrów, razy 100. ${u.Pl.nom} bez potwierdzenia w rejestrze dostają 0 punktów za ten parametr.`}
                </p>
              </details>
              <p className="note">
                Jak liczymy wynik: <Link href="/metodologia">metodologia rankingu</Link>{`. Źródła: strona ${u.sg.gen}`}
                {listing.registryConfirmed ? " i rejestry publiczne (KRS, wykaz podatników VAT)" : ""}. Ostatnia
                aktualizacja danych: {formatDate(listing.updatedAt)}. Widzisz błąd? <Link href="/dla-firm">Zgłoś korektę</Link>.
              </p>
            </section>

            {similar.length > 0 && (
              <section className="profile-section">
                <h2>Podobne {firmPhrase("few")} {where}</h2>
                <ul className="plain">
                  {similar.map((f) => (
                    <li key={f.listingId}>
                      <Link href={`/${listing.citySlug}/${f.slug}`}>{f.name}</Link>
                      {cityRanked ? ` (${f.score}/100, ${f.position}. miejsce)` : ""}
                    </li>
                  ))}
                </ul>
                <p className="note">
                  Pełne zestawienie: <Link href={`/${listing.citySlug}`}>ranking {firmPhrase("many")} {where}</Link>.
                </p>
              </section>
            )}

            <section className="profile-section">
              <h2>Najczęściej zadawane pytania o {listing.name}</h2>
              <div className="faq">
                {faq.map((f) => (
                  <details key={f.q}>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </section>

            {features.blog && <BlogLinks title="Przydatne przed podpisaniem umowy" items={blogLinks} className="profile-section blog-links" />}

            <section className="owner-band">
              <div>
                <b>To Twoja firma?</b>
                <span>Uzupełnij profil, popraw dane albo poproś o usunięcie wpisu.</span>
              </div>
              <Link className="btn-outline" href={`/wlasciciel/${listing.listingId}`}>
                Jestem właścicielem tej firmy
              </Link>
            </section>
          </div>

          <aside className="profile-aside">
            <div className="score-card">
              <span className="score-card-label">Wynik w rankingu</span>
              <b className="score-card-num">
                {score}
                <small>/100</small>
              </b>
              <p>
                {position && cityRanked ? (
                  <>
                    {position}. miejsce na {cityRanked.length} w rankingu{" "}
                    <Link href={`/${listing.citySlug}`}>{firmPhrase("many")} {where}</Link>
                  </>
                ) : (
                  <>
                    według <Link href="/metodologia">metodologii katalogu</Link>
                  </>
                )}
              </p>
              {listing.googleRating && listing.googleCount ? (
                <p className="score-card-google">
                  <Stars value={listing.googleRating} size={16} /> {listing.googleRating.toFixed(1).replace(".", ",")} ·{" "}
                  <a href="#opinie">{nOpinii(listing.googleCount)} w Google</a>
                </p>
              ) : null}
            </div>
            <LeadForm
              listingId={listing.listingId}
              firmName={listing.name}
              where={where}
              path={path}
              imageSlot={<FirmImage src={listing.logoUrl} kind="logo" name={listing.name} alt={`Logo ${listing.name}`} size="sm" />}
            />
            {audit && <AuditBox href={audit} firmName={listing.name} />}
          </aside>
        </div>
      </div>
      <ProfileStickyCta label={portal.texts.leadCta} />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              "@id": `${absoluteUrl(path)}#strona`,
              url: absoluteUrl(path),
              name: listing.name,
              inLanguage: "pl-PL",
              dateModified: new Date(listing.updatedAt).toISOString(),
              about: { "@id": `${absoluteUrl(path)}#${portal.schema.profileAnchor}` },
              isPartOf: websiteRef(),
            },
            {
              "@type": portal.schema.firmType,
              "@id": `${absoluteUrl(path)}#${portal.schema.profileAnchor}`,
              name: listing.name,
              url: listing.websiteUrl ?? absoluteUrl(path),
              mainEntityOfPage: absoluteUrl(path),
              image: listing.coverUrl ?? listing.logoUrl ?? undefined,
              logo: listing.logoUrl ?? undefined,
              telephone: listing.phone ?? undefined,
              description: listing.description ?? undefined,
              // NIP tylko dla biur potwierdzonych w rejestrze; bez aggregateRating (opinie są z Google, nie nasze).
              taxID: listing.registryConfirmed && listing.nip ? listing.nip : undefined,
              address: postalAddressLd(listing.address, listing.cityName),
              hasMap: listing.google?.mapsUrl ?? undefined,
              areaServed: (listing.cities.length > 1 ? listing.cities.map((c) => c.name) : [listing.cityName]).map((name) => ({
                "@type": "City",
                name,
              })),
              sameAs: [listing.websiteUrl, ...listing.socials.map((s) => s.url)].filter(Boolean),
            },
          ],
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [...faq, ...premiumFaq].map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <JsonLd
        data={breadcrumbLd([
          { name: "Strona główna", path: "/" },
          { name: `${capitalize(firmPhrase("few"))} ${listing.cityName}`, path: `/${listing.citySlug}` },
          { name: listing.name, path },
        ])}
      />
    </PublicShell>
  );
}
