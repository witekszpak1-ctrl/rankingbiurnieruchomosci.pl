import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";
import { BRAND } from "@/lib/landing";
import { one, type SearchParams } from "@/lib/page";
import { listDemoSites } from "@/lib/sites";

export const metadata: Metadata = {
  title: `${BRAND.name} - darmowa analiza strony i nowa strona z panelem`,
  description: "Najpierw zrobimy Ci stronę, potem zdecydujesz, czy ją kupisz. Darmowy audyt obecnej strony w kilka minut i nowa strona z panelem do obsługi klientów w około 3 godziny.",
};

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  return <Landing industry={null} examples={listDemoSites()} state={{ status: one(sp.zgloszenie), form: one(sp.f) }} back="/" />;
}
