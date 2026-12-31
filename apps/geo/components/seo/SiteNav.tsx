import Link from "next/link";

import { RANKING_PORTALS } from "@/lib/ranking-view";

type Own = Record<string, { name: string; row?: string }>;

/** Wybór strony w zakładkach SEO: osobno rankingi, strony o Tajlandii i strony z własnym rzędem (flyilo). */
export function SiteNav({ current, own, href }: { current: string; own: Own; href: (slug: string) => string }) {
  const labels = [...new Set(Object.values(own).map((s) => s.row ?? "Tajlandia"))];
  const rows = [
    { label: "Rankingi", sites: Object.entries(RANKING_PORTALS) },
    ...labels.map((label) => ({
      label,
      sites: Object.entries(own).filter(([, s]) => (s.row ?? "Tajlandia") === label).map(([slug, s]) => [slug, s.name] as [string, string]),
    })),
  ];
  return (
    <>
      {rows.map((row) => (
        <nav key={row.label} className="ptabs multi" aria-label={row.label}>
          <span className="ptabs-label">{row.label}</span>
          {row.sites.map(([slug, name]) => (
            <Link key={slug} href={href(slug)} aria-current={slug === current ? "page" : undefined}>{name}</Link>
          ))}
        </nav>
      ))}
    </>
  );
}
