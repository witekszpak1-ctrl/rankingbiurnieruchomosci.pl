import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostGrid } from "@/components/site/Blocks";
import { SiteFrame } from "@/components/site/SiteFrame";
import { postsFor } from "@/lib/knowledge";
import { getSite, siteBase } from "@/lib/sites";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getSite(slug);
  return site ? { title: `Poradnik | ${site.company.name}` } : {};
}

export default async function BlogIndex({ params }: Props) {
  const { slug } = await params;
  const site = await getSite(slug);
  if (!site) notFound();
  const base = await siteBase(slug);
  const posts = postsFor(site);
  return (
    <SiteFrame site={site} base={base} back={`${base}/blog`}>
      <section className="z-page">
        <div className="z-w">
          <div className="z-sub-head">
            <span className="z-eb">Poradnik</span>
            <h1>
              Praktycznie o <em>nieruchomościach</em>
            </h1>
            <p className="z-lead">Wskazówki dla sprzedających i kupujących, napisane prostym językiem.</p>
          </div>
          <PostGrid posts={posts} base={base} site={site} />
        </div>
      </section>
    </SiteFrame>
  );
}
