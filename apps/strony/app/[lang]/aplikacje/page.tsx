import type { Metadata } from "next";
import { AppsPage } from "@/components/fly/apps/AppsPage";
import { APPS_META_NEW } from "@/lib/aplikacje-nowe";
import { alternates, pageLang } from "@/lib/jezyki";
import { BRAND } from "@/lib/landing";
import { one, type SearchParams } from "@/lib/page";

type Props = { params: Promise<{ lang: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await pageLang(params);
  return { title: `${APPS_META_NEW.title} | ${BRAND.name}`, description: APPS_META_NEW.description, alternates: alternates(lang, "aplikacje") };
}

/** Podstrona aplikacji w nowym wyglądzie: /pl/aplikacje. */
export default async function Aplikacje({ params, searchParams }: Props) {
  const lang = await pageLang(params);
  const sp = await searchParams;
  return <AppsPage lang={lang} state={{ status: one(sp.zapytanie) }} />;
}
