import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Prose } from "@/components/site/Prose";
import { SiteFrame } from "@/components/site/SiteFrame";
import { aiReady } from "@/lib/config";
import { privacyPolicy } from "@/lib/polityka";
import { loadSettings } from "@/lib/settings";
import { getSiteEntry, siteBase } from "@/lib/sites";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getSiteEntry(slug);
  return entry ? { title: `Polityka prywatności | ${entry.site.company.name}`, robots: { index: false, follow: true } } : {};
}

/** Polityka prywatności strony klienta: dane firmy, formularze, czat i kody śledzące włączone w panelu (lib/polityka.ts). */
export default async function PolitykaPage({ params }: Props) {
  const { slug } = await params;
  const entry = await getSiteEntry(slug);
  if (!entry) notFound();
  await loadSettings();
  const { site, stored } = entry;
  const tracking = stored?.tracking ?? null;
  const base = await siteBase(slug);
  const updatedAt = Math.max(tracking?.updatedAt ?? 0, stored?.createdAt ?? 0) || Date.now();
  const body = privacyPolicy(site, tracking, { aiChat: aiReady(), updatedAt });
  return (
    <SiteFrame site={site} base={base} back={`${base}/polityka-prywatnosci`}>
      <article className="z-art">
        <div className="z-w z-art-head">
          <nav className="z-crumbs" aria-label="Okruszki">
            <a href={`${base}/`}>Strona główna</a>
          </nav>
          {site.status === "podglad" && <span className="z-badge">Wzór przygotowany automatycznie z danych firmy. Przed publikacją strony sprawdź go z prawnikiem</span>}
          <h1>Polityka prywatności</h1>
          <p className="z-lead">Jak {site.company.name} chroni dane osób, które odwiedzają tę stronę, piszą przez formularz albo czat.</p>
        </div>
        <div className="z-w z-art-body">
          <Prose body={body} />
        </div>
      </article>
    </SiteFrame>
  );
}
