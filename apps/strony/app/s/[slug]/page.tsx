import { notFound, redirect } from "next/navigation";
import { Blocks } from "@/components/site/Blocks";
import { SiteFrame } from "@/components/site/SiteFrame";
import { catchUpOffers } from "@/lib/jobs";
import { postsFor } from "@/lib/knowledge";
import { publicListings } from "@/lib/oferty";
import { formState, type SearchParams } from "@/lib/page";
import { getSite, siteBase } from "@/lib/sites";
import { demoFor } from "@/lib/stara-strona";
import { getStoredSite } from "@/lib/store";

export default async function SitePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SearchParams }) {
  const { slug } = await params;
  const site = await getSite(slug);
  if (!site) notFound();
  const base = await siteBase(slug);
  const back = base || "/";
  const sp = await searchParams;
  // Witek 9.12.2026: stary generator "tragedia" - firma z gotowym ręcznym demem widzi demo, dopóki nie kupi strony.
  if (!("generator" in (sp ?? {}))) {
    const st = await getStoredSite(slug);
    const demo = st && !st.paidAt && st.analysisId ? demoFor(st.analysisId) : null;
    if (demo) redirect(demo);
  }
  const state = formState(sp);
  await catchUpOffers(slug).catch(() => {});
  return (
    <SiteFrame site={site} base={base} back={back}>
      <Blocks site={site} base={base} back={back} state={state} posts={postsFor(site)} listings={await publicListings(slug)} />
    </SiteFrame>
  );
}
