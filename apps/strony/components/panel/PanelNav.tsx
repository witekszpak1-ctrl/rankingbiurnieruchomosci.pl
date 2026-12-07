"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Book, Chart, Eye, Gauge, House, Inbox, Key, Layout, Pen, Spark, Tag, Users } from "../Icons";

type Item = { href: string; label: string; icon: React.ReactNode; soon?: boolean };

export default function PanelNav({ base, logoText, name }: { base: string; logoText: string; name: string }) {
  const path = usePathname();
  const p = `${base}/panel`;
  const groups: { title?: string; items: Item[] }[] = [
    { items: [{ href: p, label: "Pulpit", icon: <Gauge /> }] },
    {
      title: "Sprzedaż",
      items: [
        { href: `${p}/oferty`, label: "Oferty", icon: <House /> },
        { href: `${p}/leady`, label: "Leady i CRM", icon: <Users /> },
        { href: `${p}/wiadomosci`, label: "Wiadomości i poczta", icon: <Inbox /> },
      ],
    },
    {
      title: "AI",
      items: [
        { href: `${p}/asystent`, label: "Asystent AI", icon: <Spark /> },
        { href: `${p}/wiedza`, label: "Baza wiedzy i pliki", icon: <Book /> },
      ],
    },
    {
      title: "Treści",
      items: [
        { href: `${p}/blog`, label: "Blog", icon: <Pen /> },
        { href: `${p}/frazy`, label: "Frazy", icon: <Tag /> },
        { href: `${p}/tresc`, label: "Treść strony", icon: <Layout />, soon: true },
      ],
    },
    {
      title: "Analiza",
      items: [
        { href: `${p}/statystyki`, label: "Statystyki", icon: <Chart />, soon: true },
        { href: `${p}/widocznosc-ai`, label: "Widoczność w AI", icon: <Eye />, soon: true },
      ],
    },
    {
      title: "Ustawienia",
      items: [
        { href: `${p}/uzytkownicy`, label: "Użytkownicy", icon: <Users />, soon: true },
        { href: `${p}/integracje`, label: "Integracje i piksele", icon: <Key /> },
      ],
    },
  ];
  return (
    <aside className="pn-side">
      <div className="pn-brand">
        <span className="logo-mark" style={{ background: "var(--c-primary)", color: "var(--c-on-primary)" }}>
          {logoText}
        </span>
        <div>
          {name}
          <small>Panel admina</small>
        </div>
      </div>
      <nav className="pn-nav" aria-label="Panel">
        {groups.map((g, i) => (
          <div key={i} style={{ display: "contents" }}>
            {g.title && <div className="pn-group">{g.title}</div>}
            {g.items.map((it) => (
              <Link key={it.href} href={it.href} aria-current={path === it.href ? "page" : undefined}>
                {it.icon}
                {it.label}
                {it.soon && <span className="soon">po zakupie</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
