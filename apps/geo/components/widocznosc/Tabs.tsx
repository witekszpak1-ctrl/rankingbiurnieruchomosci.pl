import Link from "next/link";

const TABS = [
  { href: "/admin/widocznosc", label: "Wyniki" },
  { href: "/admin/widocznosc/frazy", label: "Frazy" },
  { href: "/admin/widocznosc/zuzycie", label: "Zużycie i koszty" },
] as const;

export function VisibilityTabs({ current }: { current: (typeof TABS)[number]["href"] }) {
  return (
    <nav className="ptabs" aria-label="Widoczność w AI">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === current ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
