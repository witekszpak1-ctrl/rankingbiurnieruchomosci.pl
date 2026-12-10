import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/landing/Landing";
import { alternates, pageLang, ROUTES } from "@/lib/jezyki";
import { BRAND } from "@/lib/landing";
import { one, type SearchParams } from "@/lib/page";
import { listDemoSites } from "@/lib/sites";

type Props = { params: Promise<{ lang: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await pageLang(params);
  return {
    title: `Strona z panelem dla firmy i darmowa analiza obecnej strony | ${BRAND.name}`,
    description: "Najpierw zrobimy Ci stronę, potem zdecydujesz, czy ją kupisz. Darmowa analiza obecnej strony w kilka minut i nowa strona z panelem do obsługi klientów w około 3 godziny.",
    alternates: alternates(lang, "strony"),
  };
}

/** Strona z panelem i darmowa analiza obecnej strony: dawna strona główna, przeniesiona z "/" (tylko po polsku). */
export default async function Strony({ params, searchParams }: Props) {
  const lang = await pageLang(params);
  if (ROUTES.strony[lang] === null) notFound();
  const sp = await searchParams;
  return <Landing industry={null} examples={listDemoSites()} state={{ status: one(sp.zgloszenie), form: one(sp.f) }} back={`/${lang}/strony`} />;
}
