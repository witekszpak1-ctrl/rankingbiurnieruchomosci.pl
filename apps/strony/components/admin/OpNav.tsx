"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IcBoard, IcBolt, IcCard, IcChat, IcCog, IcGlobe, IcHome, IcList, IcMail, IcScan } from "./icons";

type Item = { href: string; label: string; icon: React.ReactNode; badge?: number; alert?: boolean; title?: string };

/** Na telefonie menu wysuwa się z boku (checkbox w layoucie); po wyborze zakładki chowamy je. */
function closeMenu() {
  const cb = document.getElementById("op-menu") as HTMLInputElement | null;
  if (cb) cb.checked = false;
}

/** Menu boczne panelu operatora. Liczniki (pytania bez odpowiedzi, nowi klienci) liczy layout po stronie serwera. */
export default function OpNav({ counts }: { counts: { questions: number; newProspects: number; inquiries: number; mailErrors: number; production: number; inbox?: number } }) {
  const path = usePathname();
  const groups: { title: string; items: Item[] }[] = [
    {
      title: "Sprzedaż",
      items: [
        { href: "/admin", label: "Pulpit", icon: <IcHome /> },
        { href: "/admin/klienci", label: "Klienci", icon: <IcBoard />, badge: counts.newProspects || undefined, title: counts.newProspects ? `Nowi w ostatniej dobie: ${counts.newProspects}` : undefined },
        { href: "/admin/pytania", label: "Pytania klientów", icon: <IcChat />, badge: counts.questions || undefined, alert: counts.questions > 0, title: counts.questions ? `Bez odpowiedzi: ${counts.questions}` : undefined },
        { href: "/admin/analizy", label: "Analizy stron", icon: <IcScan /> },
        { href: "/admin/baza", label: "Baza z rankingu", icon: <IcList /> },
        { href: "/admin/zapytania", label: "Aplikacje na zamówienie", icon: <IcBolt />, badge: counts.inquiries || undefined, alert: counts.inquiries > 0, title: counts.inquiries ? `Nowe zapytania: ${counts.inquiries}` : undefined },
      ],
    },
    {
      title: "Realizacja",
      items: [
        { href: "/admin/produkcja", label: "W produkcji", icon: <IcBolt />, badge: counts.production || undefined, title: counts.production ? `Robi się teraz: ${counts.production}` : undefined },
        { href: "/admin/strony", label: "Strony klientów", icon: <IcGlobe /> },
        { href: "/admin/platnosci", label: "Płatności", icon: <IcCard /> },
        { href: "/admin/poczta", label: "Poczta", icon: <IcMail />, badge: counts.mailErrors || counts.inbox || undefined, alert: counts.mailErrors > 0, title: counts.mailErrors ? `Błędy wysyłki: ${counts.mailErrors}` : counts.inbox ? `Nowe maile: ${counts.inbox}` : undefined },
      ],
    },
    {
      title: "System",
      items: [{ href: "/admin/ustawienia", label: "Ustawienia i klucze", icon: <IcCog /> }],
    },
  ];
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <nav className="op-nav" aria-label="Panel operatora">
      {groups.map((g) => (
        <div key={g.title} className="op-nav-g">
          <div className="op-nav-t">{g.title}</div>
          {g.items.map((it) => (
            <Link key={it.href} href={it.href} aria-current={active(it.href) ? "page" : undefined} onClick={closeMenu} title={it.title}>
              {it.icon}
              <span>{it.label}</span>
              {it.badge ? <b className={it.alert ? "alert" : ""}>{it.badge}</b> : null}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
