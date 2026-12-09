import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OfferCards } from "@/components/site/Blocks";
import { PhoneForm } from "@/components/site/LeadForm";
import { SiteFrame } from "@/components/site/SiteFrame";
import { areaText, dealLabel, getListing, idFromPath, kindLabel, listingPath, priceText, publicListings } from "@/lib/oferty";
import { formState, type SearchParams } from "@/lib/page";
import { getSite, siteBase, telHref } from "@/lib/sites";
import { cleanOfferTitle } from "@/lib/szablon";

type Props = { params: Promise<{ slug: string; oferta: string }> };

async function load(slug: string, path: string) {
  const l = await getListing(slug, idFromPath(path));
  return l && l.status !== "ukryta" ? l : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, oferta } = await params;
  const [site, l] = await Promise.all([getSite(slug), load(slug, oferta)]);
  if (!site || !l) return {};
  return {
    title: `${cleanOfferTitle(l.title, site.company.name)} | ${site.company.name}`,
    description: `${kindLabel(l.kind)}, ${dealLabel(l.deal).toLowerCase()}${l.place ? `, ${l.place}` : ""}. ${priceText(l)}.`,
    openGraph: l.photos[0] && /^https:/.test(l.photos[0]) ? { images: [l.photos[0]] } : undefined,
  };
}

/** Podstrona jednej oferty: galeria, najważniejsze dane, opis i formularz kontaktu przypisany do oferty. */
export default async function OfferPage({ params, searchParams }: Props & { searchParams: SearchParams }) {
  const { slug, oferta } = await params;
  const site = await getSite(slug);
  if (!site) notFound();
  const l = await load(slug, oferta);
  if (!l) notFound();
  const base = await siteBase(slug);
  const back = `${base}/oferty/${listingPath(l)}`;
  const others = (await publicListings(slug)).filter((x) => x.id !== l.id && x.status === "aktywna").slice(0, 3);
  const [main, ...rest] = l.photos;
  const c = site.company;
  const title = cleanOfferTitle(l.title, c.name);
  return (
    <SiteFrame site={site} base={base} back={back}>
      <section className="z-page">
        <div className="z-w">
          <div className="z-op-head">
            <nav className="z-crumbs" aria-label="Okruszki">
              <a href={`${base}/`}>Strona główna</a>
              <span aria-hidden="true">/</span>
              <a href={`${base}/oferty`}>Oferty</a>
            </nav>
            <span className="z-eb">
              {kindLabel(l.kind)} · {dealLabel(l.deal)}
              {l.status === "sprzedana" ? ` · ${l.deal === "wynajem" ? "Wynajęte" : "Sprzedane"}` : ""}
            </span>
            <h1>{title}</h1>
            {l.place && <p className="z-loc">{l.place}</p>}
          </div>
          {main && (
            <div className={`z-gal${rest.length >= 2 ? "" : " z-gal-1"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={main} alt={title} fetchPriority="high" />
              {rest.slice(0, 2).map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p} src={p} alt="" loading="lazy" />
              ))}
            </div>
          )}
          <div className="z-op-grid">
            <div className="z-op-main">
              <div className="z-kv">
                <div>
                  <small>Cena</small>
                  <b>{priceText(l)}</b>
                </div>
                {l.area ? (
                  <div>
                    <small>Powierzchnia</small>
                    <b>{areaText(l)}</b>
                  </div>
                ) : null}
                {l.rooms ? (
                  <div>
                    <small>Pokoje</small>
                    <b>{l.rooms}</b>
                  </div>
                ) : null}
                <div>
                  <small>Rodzaj</small>
                  <b>{kindLabel(l.kind)}</b>
                </div>
              </div>
              <h2>Opis</h2>
              <div className="z-opis">
                {(l.description || "Szczegóły tej oferty przekażemy telefonicznie.")
                  .split(/\n\s*\n/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
              </div>
              {rest.length > 2 && (
                <>
                  <h2>Zdjęcia</h2>
                  <div className="z-galeria">
                    {rest.slice(2).map((p) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={p} src={p} alt="" loading="lazy" />
                    ))}
                  </div>
                </>
              )}
            </div>
            <aside className="z-side" id="f-oferta">
              <div className="z-cena">{priceText(l)}</div>
              {l.price && l.area && l.deal === "sprzedaz" ? <div className="z-m2">{Math.round(l.price / l.area).toLocaleString("pl-PL")} zł/m²</div> : null}
              {c.phone && (
                <a className="z-b z-b-red z-b-full" href={telHref(c.phone)} style={{ marginTop: 20 }}>
                  Zadzwoń: {c.phone}
                </a>
              )}
              <p className="z-sym">Albo zostaw numer, oddzwonimy w sprawie tej oferty:</p>
              <PhoneForm site={site} back={back} source="oferta" state={formState(await searchParams)} button="Proszę o kontakt" policy={`${base}/polityka-prywatnosci`} />
            </aside>
          </div>
        </div>
      </section>
      {others.length > 0 && (
        <section className="z-offers">
          <div className="z-w">
            <span className="z-eb">Oferty</span>
            <h2 className="z-h2">
              Zobacz <em>też</em>
            </h2>
            <OfferCards listings={others} base={base} site={site} />
          </div>
        </section>
      )}
    </SiteFrame>
  );
}
