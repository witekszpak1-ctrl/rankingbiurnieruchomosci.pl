import Link from "next/link";

const TABS = [
  { href: "/admin/seo", label: "Frazy" },
  { href: "/admin/seo/blog", label: "Pytania na bloga" },
  { href: "/admin/seo/software-house", label: "Software house" },
] as const;

export function SeoTabs({ current }: { current: (typeof TABS)[number]["href"] }) {
  return (
    <nav className="ptabs" aria-label="SEO">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === current ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
