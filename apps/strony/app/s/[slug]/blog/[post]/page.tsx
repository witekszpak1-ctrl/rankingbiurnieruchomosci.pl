import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostGrid } from "@/components/site/Blocks";
import { PhoneForm } from "@/components/site/LeadForm";
import { Prose } from "@/components/site/Prose";
import { SiteFrame } from "@/components/site/SiteFrame";
import { postPhoto, postsFor } from "@/lib/knowledge";
import { formState, type SearchParams } from "@/lib/page";
import { getSite, siteBase } from "@/lib/sites";

type Props = { params: Promise<{ slug: string; post: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, post } = await params;
  const site = await getSite(slug);
  const p = site && postsFor(site).find((x) => x.slug === post);
  return site && p ? { title: `${p.title} | ${site.company.name}`, description: p.lead } : {};
}

export default async function BlogPostPage({ params, searchParams }: Props & { searchParams: SearchParams }) {
  const { slug, post } = await params;
  const site = await getSite(slug);
  if (!site) notFound();
  const posts = postsFor(site);
  const p = posts.find((x) => x.slug === post);
  if (!p) notFound();
  const base = await siteBase(slug);
  const back = `${base}/blog/${p.slug}`;
  const state = formState(await searchParams);
  const others = posts.filter((x) => x.slug !== p.slug);
  const cover = postPhoto(site, p.slug);
  return (
    <SiteFrame site={site} base={base} back={back}>
      <article className="article">
        <div className="article-head">
          <nav className="crumbs" aria-label="Okruszki">
            <a href={`${base}/`}>Strona główna</a>
            <span aria-hidden="true">/</span>
            <a href={`${base}/blog`}>Poradnik</a>
          </nav>
          {site.status === "podglad" && <span className="sample-badge">Przykładowy artykuł, w panelu podmienisz go na własny</span>}
          <h1>{p.title}</h1>
          <p className="lead">{p.lead}</p>
          <span className="article-meta">{p.minutes} min czytania</span>
        </div>
        {cover && (
          <figure className="article-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt="" decoding="async" />
          </figure>
        )}
        <div className="article-body">
          <Prose body={p.body} />
        </div>
        <div className="cta-panel cta-panel-sm" id="f-artykul">
          <div>
            <span className="eyebrow eyebrow-light">Bezpłatna porada</span>
            <h2>
              Masz pytania o <em>swoją sprawę?</em>
            </h2>
            <p>Zostaw numer telefonu, oddzwonimy i doradzimy bezpłatnie.</p>
          </div>
          <PhoneForm site={site} back={back} source="artykul" state={state} button="Proszę o kontakt" policy={`${base}/polityka-prywatnosci`} />
        </div>
      </article>
      {others.length > 0 && (
        <section className="sec sec-alt">
          <div className="wrap">
            <div className="sec-head">
              <span className="eyebrow">Poradnik</span>
              <h2>
                Przeczytaj <em>też</em>
              </h2>
            </div>
            <PostGrid posts={others} base={base} site={site} />
          </div>
        </section>
      )}
    </SiteFrame>
  );
}
