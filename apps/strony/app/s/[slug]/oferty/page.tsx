import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OfferCards } from "@/components/site/Blocks";
import { PhoneForm } from "@/components/site/LeadForm";
import { SiteFrame } from "@/components/site/SiteFrame";
import { publicListings } from "@/lib/oferty";
import { formState, type SearchParams } from "@/lib/page";
import { getSite, siteBase } from "@/lib/sites";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getSite(slug);
  return site ? { title: `Oferty | ${site.company.name}`, description: `Aktualne oferty nieruchomości: ${site.company.name}${site.company.city ? `, ${site.company.city}` : ""}.` } : {};
}

/** Wszystkie oferty biura (aktywne, potem sprzedane), z filtrem sprzedaż / wynajem. */
export default async function OffersIndex({ params, searchParams }: Props & { searchParams: SearchParams }) {
  const { slug } = await params;
  const site = await getSite(slug);
  if (!site) notFound();
  const base = await siteBase(slug);
  const sp = await searchParams;
  const deal = sp.typ === "wynajem" || sp.typ === "sprzedaz" ? sp.typ : null;
  const all = await publicListings(slug);
  const list = deal ? all.filter((l) => l.deal === deal) : all;
  const back = `${base}/oferty`;
  return (
    <SiteFrame site={site} base={base} back={back}>
      <section className="z-page">
        <div className="z-w">
          <div className="z-sub-head">
            <nav className="z-crumbs" aria-label="Okruszki">
              <a href={`${base}/`}>Strona główna</a>
              <span aria-hidden="true">/</span>
              <span>Oferty</span>
            </nav>
            <span className="z-eb" style={{ marginTop: 26 }}>
              Oferty
            </span>
            <h1>
              Nasze <em>oferty</em>
            </h1>
            <p className="z-lead">{all.length ? `Aktualnie ${all.filter((l) => l.status === "aktywna").length} ofert. Zadzwoń albo zostaw numer, a opowiemy o szczegółach.` : "Nowe oferty pojawią się tu wkrótce. Zostaw numer, a damy znać o pasujących."}</p>
          </div>
          {all.some((l) => l.deal === "wynajem") && all.some((l) => l.deal === "sprzedaz") && (
            <div className="z-tabs">
              <a aria-current={deal ? undefined : "page"} href={back}>
                Wszystkie
              </a>
              <a aria-current={deal === "sprzedaz" ? "page" : undefined} href={`${back}?typ=sprzedaz`}>
                Sprzedaż
              </a>
              <a aria-current={deal === "wynajem" ? "page" : undefined} href={`${back}?typ=wynajem`}>
                Wynajem
              </a>
            </div>
          )}
          {list.length > 0 && <OfferCards listings={list} base={base} site={site} all />}
        </div>
      </section>
      <section className="z-talk" style={{ paddingTop: 0 }} aria-label="Rozmowa">
        <div className="z-w">
          <div className="z-box" id="f-oferty">
            <div>
              <h2>
                Powiedz, czego <em>szukasz</em>
              </h2>
              <p>Zostaw numer telefonu, oddzwonimy z ofertami, których jeszcze nie ma na stronie.</p>
            </div>
            <PhoneForm site={site} back={back} source="oferty" state={formState(sp)} button="Proszę o kontakt" policy={`${base}/polityka-prywatnosci`} />
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
