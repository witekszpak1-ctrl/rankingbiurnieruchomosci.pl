import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OfferCards } from "@/components/site/Blocks";
import { PhoneForm } from "@/components/site/LeadForm";
import { SiteFrame } from "@/components/site/SiteFrame";
import { areaText, dealLabel, getListing, idFromPath, kindLabel, listingPath, priceText, publicListings } from "@/lib/oferty";
import { formState, type SearchParams } from "@/lib/page";
import { getSite, siteBase, telHref } from "@/lib/sites";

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
    title: `${l.title} | ${site.company.name}`,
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
  return (
    <SiteFrame site={site} base={base} back={back}>
      <section className="of-page">
        <div className="wrap">
          <nav className="crumbs" aria-label="Okruszki">
            <a href={`${base}/`}>Strona główna</a>
            <span aria-hidden="true">/</span>
            <a href={`${base}/oferty`}>Oferty</a>
          </nav>
          <h1 style={{ marginTop: 12 }}>{l.title}</h1>
          <div className="of-facts">
            <span>{kindLabel(l.kind)}</span>
            <span>{dealLabel(l.deal)}</span>
            {l.area && <span>{areaText(l)}</span>}
            {l.rooms && <span>{l.rooms} pok.</span>}
            {l.place && <span>{l.place}</span>}
            {l.status === "sprzedana" && <b>{l.deal === "wynajem" ? "Wynajęte" : "Sprzedane"}</b>}
          </div>
          {main && (
            <div className="of-gal">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="of-main" src={main} alt={l.title} />
              {rest.slice(0, 2).map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="of-side" key={p} src={p} alt="" loading="lazy" />
              ))}
            </div>
          )}
          {rest.length > 2 && (
            <div className="of-more">
              {rest.slice(2).map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p} src={p} alt="" loading="lazy" />
              ))}
            </div>
          )}
          <div className="of-cols">
            <div>
              <h2>Opis</h2>
              <div className="of-desc">{l.description || "Szczegóły tej oferty przekażemy telefonicznie."}</div>
            </div>
            <aside className="of-aside" id="f-oferta">
              <div className="muted">Cena</div>
              <div className="of-price">{priceText(l)}</div>
              {l.price && l.area && l.deal === "sprzedaz" ? <div className="muted">{Math.round(l.price / l.area).toLocaleString("pl-PL")} zł/m²</div> : null}
              {c.phone && (
                <p style={{ margin: "18px 0 12px" }}>
                  <a className="sbtn sbtn-main" href={telHref(c.phone)} style={{ width: "100%", justifyContent: "center" }}>
                    Zadzwoń: {c.phone}
                  </a>
                </p>
              )}
              <p style={{ margin: "0 0 8px" }}>Albo zostaw numer, oddzwonimy w sprawie tej oferty:</p>
              <PhoneForm site={site} back={back} source="oferta" state={formState(await searchParams)} button="Proszę o kontakt" policy={`${base}/polityka-prywatnosci`} />
            </aside>
          </div>
        </div>
      </section>
      {others.length > 0 && (
        <section className="sec sec-alt">
          <div className="wrap">
            <div className="sec-head">
              <span className="eyebrow">Oferty</span>
              <h2>
                Zobacz <em>też</em>
              </h2>
            </div>
            <OfferCards listings={others} base={base} />
          </div>
        </section>
      )}
    </SiteFrame>
  );
}
