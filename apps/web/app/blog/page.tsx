import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd, PublicShell } from "@/components/SiteChrome";
import { BLOG_PATH, blogPath, coverPath, type BlogCategory } from "@/lib/blog";
import { allPosts } from "@/lib/blog-content";
import { getBlogOverrides, isHidden, withOverride } from "@/lib/blog-overrides";
import { cityPairs, loadBlogData } from "@/lib/blog-stats";
import { absoluteUrl, formatDate } from "@/lib/format";
import { currentPortal } from "@/lib/portal";
import { breadcrumbLd, organizationLd, pageMetadata, websiteRef } from "@/lib/seo";

export const revalidate = 86400;

const portal = currentPortal();
const live = portal.features.blogLive;
const about = portal.terms.phrase.locPl;

export const metadata: Metadata = pageMetadata({
  title: live ? "Blog o biurach nieruchomości: dane, porównania miast, prowizje" : `Blog o ${about}: rankingi, ceny, porównania`,
  description: live
    ? "Artykuły z danymi katalogu biur nieruchomości: oceny biur w miastach, prowizje za sprzedaż i najem, staż firm, porównania miast i poradniki."
    : `Artykuły o ${about}: zestawienia z danych naszego katalogu, ceny usług, porównania i odpowiedzi na pytania klientów.`,
  path: BLOG_PATH,
});

const SECTIONS: { category: BlogCategory; title: string; lead: string }[] = [
  { category: "Dane", title: "Dane z katalogu", lead: `Zestawienia z danych o ${about} w całej Polsce.` },
  { category: "Porównania", title: "Porównania", lead: "Miasta, firmy i rozwiązania obok siebie, na tych samych zasadach." },
  {
    category: "Poradnik",
    title: "Poradniki",
    lead: live
      ? "Odpowiedzi na pytania kupujących, sprzedających i wynajmujących, z liczbami z cenników biur."
      : "Odpowiedzi na pytania, które najczęściej wpisują klienci: ceny, umowy, przepisy i wybór firmy.",
  },
];

const GUIDES = [
  { href: "/poradnik/ile-bierze-biuro-nieruchomosci", title: "Ile bierze biuro nieruchomości za sprzedaż mieszkania" },
  { href: "/poradnik/jak-sprawdzic-biuro-nieruchomosci", title: "Jak sprawdzić biuro nieruchomości" },
  { href: "/poradnik/biura-z-jawnym-cennikiem", title: "Biura z jawnym cennikiem" },
  { href: "/raporty/prowizje-biur-nieruchomosci-2026", title: "Raport: prowizje biur nieruchomości 2026" },
];

export default async function BlogIndex() {
  const data = live ? await loadBlogData().catch(() => null) : null;
  const overrides = await getBlogOverrides();
  const pairs = (data ? cityPairs(data.cities) : []).filter((p) => !isHidden(`porownanie-${p.slug}`, overrides));
  const posts = (await allPosts()).filter((p) => !isHidden(p.slug, overrides))
    .map((p) => withOverride(p, overrides))
    .sort((a, b) => (b.published > a.published ? 1 : b.published < a.published ? -1 : 0));
  return (
    <PublicShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          "@id": `${absoluteUrl(BLOG_PATH)}#blog`,
          name: live ? "Blog Rankingu biur nieruchomości" : `Blog ${portal.brandName}`,
          url: absoluteUrl(BLOG_PATH),
          inLanguage: "pl-PL",
          publisher: organizationLd(),
          isPartOf: websiteRef(),
          blogPost: posts.map((p) => ({
            "@type": "BlogPosting",
            headline: p.h1,
            image: p.image ?? absoluteUrl(coverPath(p.slug)),
            url: absoluteUrl(blogPath(p.slug)),
            datePublished: p.published,
            dateModified: p.modified,
          })),
        }}
      />
      <JsonLd
        data={breadcrumbLd([
          { name: "Strona główna", path: "/" },
          { name: "Blog", path: BLOG_PATH },
        ])}
      />
      <p className="crumbs">
        <Link href="/">Strona główna</Link> / Blog
      </p>
      <h1>{`Blog o ${about}`}</h1>
      <p className="lead-text">
        {live
          ? "Piszemy na podstawie danych, które zbieramy o biurach nieruchomości w całej Polsce: rejestrów firm, cenników ze stron biur, ocen Google i ofert. Przy każdym artykule podajemy, z jakiego dnia są liczby."
          : `Piszemy na podstawie danych, które zbieramy o ${about} w całej Polsce, i sprawdzonych źródeł: rejestrów, przepisów i cenników. Przy każdym artykule podajemy, z jakiego dnia są liczby.`}
      </p>

      {SECTIONS.map((s) => {
        const list = posts.filter((p) => p.category === s.category);
        if (list.length === 0) return null;
        return (
          <section key={s.category}>
            <h2 className="blog-h2">{s.title}</h2>
            <p className="note">{s.lead}</p>
            <ul className="blog-list">
              {list.map((p) => (
                <li key={p.slug}>
                  <Link href={blogPath(p.slug)}>
                    {(live || p.image) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="blog-thumb" src={p.image ?? coverPath(p.slug)} width={1200} height={630} alt="" loading="lazy" />
                    )}
                    <b>{p.h1}</b>
                    <span>{p.description}</span>
                    <small>{formatDate(p.published)}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {pairs.length > 0 && (
        <section>
          <h2>Porównania miast</h2>
          <p className="note">Dwa miasta obok siebie: liczba biur, oceny klientów, staż, cenniki i prowizje.</p>
          <ul className="blog-list pairs">
            {pairs.map((p) => (
              <li key={p.slug}>
                <Link href={blogPath(`porownanie/${p.slug}`)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="blog-thumb" src={coverPath(`porownanie-${p.slug}`)} width={1200} height={630} alt="" loading="lazy" />
                  <b>
                    {p.a.name} czy {p.b.name}?
                  </b>
                  <span>
                    {p.a.firms} wobec {p.b.firms} biur w katalogu, oceny, staż, usługi i prowizje.
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {portal.features.reports && (
        <section>
          <h2>Poradniki i raporty</h2>
          <ul className="cards">
            {GUIDES.map((g) => (
              <li key={g.href}>
                <Link href={g.href}>{g.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PublicShell>
  );
}
