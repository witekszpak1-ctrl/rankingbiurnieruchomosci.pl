import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEFAULT_LANG, READY_LANGS, ROUTES, isReady, type Lang, type RouteKey } from "./trasy";

export * from "./trasy";

/** Język strony z parametru adresu (app/[lang]/...). Nieznany albo jeszcze nieprzetłumaczony język = 404. */
export async function pageLang(params: Promise<{ lang: string }>): Promise<Lang> {
  const { lang } = await params;
  if (!isReady(lang)) notFound();
  return lang;
}

/** Pełny adres serwisu do znaczników hreflang (zmienna STRONY_URL, zapasowo domena produkcyjna). */
const SITE = (process.env.STRONY_URL ?? "").trim().replace(/\/+$/, "") || "https://flyilo.com";

/** Pełny adres strony w danym języku do znaczników hreflang (zawsze adres docelowy z przedrostkiem). */
function langPath(lang: Lang, key: RouteKey): string | null {
  const slug = ROUTES[key][lang];
  if (slug === null) return null;
  return `${SITE}/${lang}${slug ? `/${slug}` : ""}`;
}

/** Znaczniki hreflang dla gotowych języków i x-default (wersja polska). Do metadata.alternates. */
export function alternates(lang: Lang, key: RouteKey): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const l of READY_LANGS) {
    const p = langPath(l, key);
    if (p) languages[l] = p;
  }
  const def = langPath(DEFAULT_LANG, key);
  if (def) languages["x-default"] = def;
  return { canonical: langPath(lang, key) ?? undefined, languages };
}
