import type { Metadata } from "next";
import { Strony3D } from "@/components/strony3d/Strony3D";
import { dict } from "@/lib/i18n";
import { alternates, pageLang } from "@/lib/jezyki";
import { fill, zl } from "@/lib/oferta";
import { one, type SearchParams } from "@/lib/page";
import { S3D_FROM } from "@/lib/strony3d";

type Props = { params: Promise<{ lang: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await pageLang(params);
  const t = dict(lang).s3d.meta;
  return { title: t.title, description: fill(t.description, { from: zl(S3D_FROM, lang) }), alternates: alternates(lang, "strony-3d") };
}

/** Podstrona stron 3D: /pl/strony-3d (później też /en/3d-websites i /de/3d-webseiten). */
export default async function Page({ params, searchParams }: Props) {
  const lang = await pageLang(params);
  const sp = await searchParams;
  return <Strony3D lang={lang} state={{ status: one(sp.zapytanie) }} />;
}
