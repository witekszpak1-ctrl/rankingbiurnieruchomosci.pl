import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/landing/Landing";
import { BRAND, getIndustry } from "@/lib/landing";
import { one, type SearchParams } from "@/lib/page";
import { getDemoSite } from "@/lib/sites";
import type { Site } from "@/lib/types";

type Props = { params: Promise<{ branza: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { branza } = await params;
  const ind = getIndustry(branza);
  if (!ind) return {};
  return { title: `Strona ${ind.forWhom} w 3 godziny | ${BRAND.name}`, description: ind.heroLead };
}

/** Landing dla jednej branży: własne problemy, przykłady stron i frazy. */
export default async function IndustryLanding({ params, searchParams }: Props & { searchParams: SearchParams }) {
  const { branza } = await params;
  const industry = getIndustry(branza);
  if (!industry) notFound();
  const sp = await searchParams;
  const examples = industry.examples.map(getDemoSite).filter((s): s is Site => Boolean(s));
  return <Landing industry={industry} examples={examples} state={{ status: one(sp.zgloszenie), form: one(sp.f) }} back={`/dla/${industry.slug}`} />;
}
