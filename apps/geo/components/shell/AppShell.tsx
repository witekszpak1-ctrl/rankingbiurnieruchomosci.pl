import Link from "next/link";
import type { ReactNode } from "react";

import { auditFormAction, logoutAction } from "@/app/actions";
import { Icon, Logo, type IconName } from "@/components/ui/Icon";
import { Pill } from "@/components/ui/ui";
import type { User } from "@/lib/auth";
import { listPortalNav } from "@/lib/master-repo";
import { countUnreadMail } from "@/lib/poczta-repo";
import { countOpen } from "@/lib/zgloszenia-repo";
import { loadPanelContext, type PanelContext } from "@/lib/panel-repo";

import { MobileNav } from "./MobileNav";
import { SlashFocus } from "./SlashFocus";

/**
 * Powłoka zalogowanych stron: pasek boczny (przełącznik firmy, grupy nawigacji, karta pakietu), górny pasek
 * (wyszukiwanie domeny ze skrótem "/") i treść. Strony przekazują `current` (adres pozycji menu do podświetlenia).
 */

/** `alert`: czerwony licznik rzeczy, na które ktoś czeka. */
type Item = { href: string; label: string; icon: IconName; badge?: string; alert?: number };
type Group = { title: string; items: Item[] };

/** Content Studio wszystkich portali: osobna aplikacja pod tym adresem (next.config.mjs, rewrites), więc link jest zwykły, bez <Link>. */
const STUDIO_HREF = "/admin/content-studio/blog";

/** Grupy nawigacji administratora (Master Dashboard). Pozycje portali pojawiają się tylko w sekcji "Portale". */
function adminGroups(portalNav: { slug: string; name: string }[], waiting: number, mails: number): Group[] {
  return [
    { title: "Pulpit", items: [{ href: "/admin", label: "Przegląd całości", icon: "home" }, { href: "/admin/zgloszenia", label: "Zgłoszenia z portali", icon: "list", alert: waiting }, { href: "/admin/poczta", label: "Poczta portali", icon: "mail", alert: mails }] },
    {
      title: "Portale",
      items: [
        { href: "/admin/portale", label: "Wszystkie portale", icon: "globe" },
        ...portalNav.map((p): Item => ({ href: `/admin/portale/${p.slug}`, label: p.name, icon: "building" })),
      ],
    },
    { title: "Treści", items: [{ href: STUDIO_HREF, label: "Content Studio", icon: "file" }] },
    {
      title: "Dane",
      items: [
        { href: "/admin/harmonogram", label: "Harmonogram", icon: "list" },
        { href: "/admin/robot", label: "Robot i kolejki", icon: "bolt" },
        { href: "/admin/koszty", label: "Koszty API", icon: "wallet" },
        { href: "/admin/prompt", label: "Prompt opisów", icon: "quote" },
        { href: "/admin/historia", label: "Historia zmian", icon: "list" },
      ],
    },
    { title: "Widoczność AI", items: [{ href: "/admin/widocznosc", label: "Widoczność w AI", icon: "sparkle" }, { href: "/admin/analizy", label: "Analizy na żywo", icon: "bolt" }] },
    { title: "SEO", items: [{ href: "/admin/seo", label: "Badanie fraz", icon: "search" }, { href: "/admin/seo/blog", label: "Pytania na bloga", icon: "quote" }] },
    { title: "Ruch", items: [{ href: "/admin/ruch", label: "Ruch i boty", icon: "eye" }] },
    { title: "Ustawienia", items: [{ href: "/admin/ustawienia", label: "Klucze API i piksele", icon: "settings" }] },
    {
      title: "Biznes",
      items: [
        { href: "/admin/uzytkownicy", label: "Użytkownicy", icon: "users" },
        { href: "/admin/partnerzy", label: "Partnerzy", icon: "gift" },
        { href: "/admin/lista", label: "Lista oczekujących", icon: "list" },
        { href: "/admin/kontakt", label: "Wiadomości", icon: "mail" },
      ],
    },
  ];
}

/** Całe menu administratora. Bierze je też Content Studio (/api/studio/kto), żeby w obu aplikacjach było takie samo. */
export function adminMenu(portalNav: { slug: string; name: string }[], waiting: number, mails: number): Group[] {
  return [
    ...adminGroups(portalNav, waiting, mails),
    { title: "Konto", items: [{ href: "/panel", label: "Panel klienta", icon: "chart" }, { href: "/panel/ustawienia", label: "Ustawienia", icon: "settings" }] },
  ];
}

function groups(user: User, ctx: PanelContext | null, current: string, portalNav: { slug: string; name: string }[], waiting: number, mails: number): Group[] {
  // W administracji menu pokazuje tylko grupy administratora i dojście do panelu klienta.
  if (user.isAdmin && current.startsWith("/admin")) return adminMenu(current.startsWith("/admin/portale") ? portalNav : [], waiting, mails);
  const d = ctx?.domain ? `/audyt/${encodeURIComponent(ctx.domain)}` : "/audyt";
  const done = ctx ? ctx.steps.filter((s) => s.done).length : 0;
  const total = ctx ? ctx.steps.length : 0;
  const g: Group[] = [
    {
      title: "Widoczność",
      items: [
        { href: "/panel", label: "Pulpit", icon: "home", badge: ctx && done < total ? `${done}/${total}` : undefined },
        { href: d, label: "Audyt", icon: "chart" },
        { href: `${d}${ctx?.domain ? "#konkurencja" : ""}`, label: "Konkurencja", icon: "users" },
        { href: `${d}${ctx?.domain ? "#zrodla" : ""}`, label: "Źródła", icon: "link" },
      ],
    },
    { title: "Rozwój", items: [{ href: "/partner/panel", label: "Program partnerski", icon: "gift" }] },
    { title: "Konto", items: [{ href: "/panel/ustawienia", label: "Ustawienia", icon: "settings" }] },
  ];
  if (user.isAdmin) g.push({ title: "Administracja", items: [{ href: "/admin", label: "Master Dashboard", icon: "shield", alert: waiting + mails }] });
  return g;
}

function Nav({ user, ctx, current, portalNav, waiting, mails }: { user: User; ctx: PanelContext | null; current: string; portalNav: { slug: string; name: string }[]; waiting: number; mails: number }) {
  const gs = groups(user, ctx, current, portalNav, waiting, mails);
  return (
    <>
      {gs.map((g) => (
        <div className="nav-group" key={g.title}>
          <div className="nav-title">{g.title}</div>
          {g.items.map((i) => {
            const inside = (
              <>
                <Icon name={i.icon} size={18} />
                {i.label}
                {i.badge ? <span className="badge">{i.badge}</span> : null}
                {i.alert ? <span className="badge alert" aria-label={`czeka: ${i.alert}`}>{i.alert > 99 ? "99+" : i.alert}</span> : null}
              </>
            );
            return i.href === STUDIO_HREF ? (
              <a key={i.href} href={i.href} className="nav-a">{inside}</a>
            ) : (
              <Link key={i.label + i.href} href={i.href} className="nav-a" aria-current={i.href === current ? "page" : undefined}>{inside}</Link>
            );
          })}
          {g.title === "Konto" ? (
            <form action={logoutAction}>
              <button type="submit" className="nav-btn">
                <Icon name="logout" size={18} />
                Wyloguj
              </button>
            </form>
          ) : null}
        </div>
      ))}
    </>
  );
}

function SidebarBody({ user, ctx, current, portalNav, waiting, mails }: { user: User; ctx: PanelContext | null; current: string; portalNav: { slug: string; name: string }[]; waiting: number; mails: number }) {
  const orgName = ctx?.primary?.name ?? user.name ?? user.email;
  const plan = ctx?.primary?.planName ?? "Free";
  const initial = (orgName.trim()[0] ?? "G").toUpperCase();
  return (
    <>
      <Link href="/" className="logo" aria-label="AI Stats">
        <Logo />
      </Link>
      <div className="org">
        <span className="avatar">{initial}</span>
        <div className="org-t">
          <b>{orgName}</b>
          <span>Pakiet {plan}</span>
        </div>
      </div>
      <Nav user={user} ctx={ctx} current={current} portalNav={portalNav} waiting={waiting} mails={mails} />
      <div className="sidebar-foot">
        <div className="upgrade">
          <b>Pakiety płatne wkrótce</b>
          <p>Monitoring co tydzień, historia i raporty. Płatności jeszcze nie działają.</p>
          <Link className="btn sm soft" href="/#cennik">
            Zobacz pakiety
          </Link>
        </div>
      </div>
    </>
  );
}

export async function AppShell({
  user,
  current,
  children,
}: {
  user: User;
  /** Adres pozycji menu do podświetlenia, np. "/admin/pomiary". */
  current: string;
  children: ReactNode;
}) {
  let ctx: PanelContext | null = null;
  try {
    ctx = await loadPanelContext(user.id);
  } catch {
    ctx = null; // powłoka nie może wywrócić strony, gdy pulpit nie da się policzyć
  }
  const [waiting, mails] = user.isAdmin ? await Promise.all([countOpen(), countUnreadMail()]) : [0, 0];
  let portalNav: { slug: string; name: string }[] = [];
  if (user.isAdmin && current.startsWith("/admin/portale")) {
    try {
      portalNav = await listPortalNav();
    } catch {
      portalNav = []; // brak migracji 0005 nie może wywrócić strony
    }
  }
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Menu główne">
        <SidebarBody user={user} ctx={ctx} current={current} portalNav={portalNav} waiting={waiting} mails={mails} />
      </aside>
      <div className="shell-main">
        <header className="topbar">
          <MobileNav alert={waiting + mails}>
            <SidebarBody user={user} ctx={ctx} current={current} portalNav={portalNav} waiting={waiting} mails={mails} />
          </MobileNav>
          <form action={auditFormAction} className="search" role="search">
            <span className="s-ic">
              <Icon name="search" size={16} />
            </span>
            <input id="topsearch" name="domain" type="text" maxLength={300} placeholder="Sprawdź domenę, np. mojafirma.pl" autoComplete="off" aria-label="Sprawdź audyt domeny" />
            <kbd aria-hidden="true">/</kbd>
          </form>
          <div className="top-right">
            {waiting ? <Link href="/admin/zgloszenia" className="top-alert" title="Zgłoszenia, które czekają" aria-label={`Zgłoszenia z portali, czeka: ${waiting}`}><Icon name="mail" size={18} /><span className="badge alert">{waiting > 99 ? "99+" : waiting}</span></Link> : null}
            {user.isAdmin ? <Pill tone="brand">Administrator</Pill> : null}
            <div className="user-chip">
              <span className="avatar">{(user.email[0] ?? "G").toUpperCase()}</span>
              <span className="em">{user.email}</span>
            </div>
          </div>
        </header>
        <SlashFocus targetId="topsearch" />
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
