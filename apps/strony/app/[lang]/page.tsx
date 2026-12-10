import type { Metadata } from "next";
import { HomePage } from "@/components/fly/HomePage";
import { dict } from "@/lib/i18n";
import { alternates, pageLang } from "@/lib/jezyki";
import { one, type SearchParams } from "@/lib/page";

type Props = { params: Promise<{ lang: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await pageLang(params);
  const t = dict(lang).home.meta;
  return { title: t.title, description: t.description, alternates: alternates(lang, "home") };
}

/** Nowa strona główna: /pl (później też /en i /de). */
export default async function Home({ params, searchParams }: Props) {
  const lang = await pageLang(params);
  const sp = await searchParams;
  return <HomePage lang={lang} state={{ status: one(sp.zapytanie) }} />;
}
