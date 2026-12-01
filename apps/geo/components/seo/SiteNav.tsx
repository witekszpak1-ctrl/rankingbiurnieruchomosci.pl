import Link from "next/link";

import { RANKING_PORTALS } from "@/lib/ranking-view";

/** Wybór strony w zakładkach SEO: osobno rankingi i strony o Tajlandii. */
export function SiteNav({ current, own, href }: { current: string; own: Record<string, { name: string }>; href: (slug: string) => string }) {
  const rows = [
    { label: "Rankingi", sites: Object.entries(RANKING_PORTALS) },
    { label: "Tajlandia", sites: Object.entries(own).map(([slug, s]) => [slug, s.name] as const) },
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
