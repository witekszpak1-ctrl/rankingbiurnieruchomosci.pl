import { runningCount } from "@/lib/produkcja";
import { countUnread } from "@/lib/poczta-odbior";
import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { redirect } from "next/navigation";
import { IcExt, IcMenu, IcOut, IcSearch } from "@/components/admin/icons";
import OpNav from "@/components/admin/OpNav";
import { isOperator, sessionEmail } from "@/lib/auth";
import { isProd, operators } from "@/lib/config";
import { BRAND } from "@/lib/landing";
import { loadSettings } from "@/lib/settings";
import { countAnalyses, listInquiries, listMails, listOrders } from "@/lib/store";
import "@/components/ui/ui.css";
import "@/components/admin/admin.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel operatora", robots: { index: false, follow: false } };

/** Panel operatora (nasz CRM): menu po lewej, wyszukiwarka klientów na górze, treść zakładki obok. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const email = await sessionEmail();
  if (!isOperator(email)) redirect("/logowanie?dalej=%2Fadmin");
  await loadSettings();
  const day = Date.now() - 24 * 3600_000;
  const week = Date.now() - 7 * 24 * 3600_000;
  const [orders, newProspects, mails, inquiries, production, inbox] = await Promise.all([listOrders(), countAnalyses(day), listMails(200), listInquiries(), runningCount().catch(() => 0), countUnread().catch(() => 0)]);
  const counts = {
    questions: orders.filter((o) => (o.status ?? "nowe") === "nowe").length,
    newProspects,
    inquiries: inquiries.filter((q) => (q.status ?? "nowe") === "nowe").length,
    mailErrors: mails.filter((m) => m.status === "blad" && m.createdAt > week).length,
    production,
    inbox,
  };
  const me = (email ?? "").split("@")[0];
  return (
    <div className="ui op">
      <input type="checkbox" id="op-menu" className="op-menu-cb" aria-hidden tabIndex={-1} />
      <label htmlFor="op-menu" className="op-veil" aria-hidden />
      <aside className="op-side">
        <a className="op-brand" href="/admin">
          <Logo height={26} title={`${BRAND.name}, panel operatora`} />
          <small>Panel operatora</small>
        </a>
        <OpNav counts={counts} />
        <div className="op-me">
          <span className="op-me-av">{me.slice(0, 2).toUpperCase()}</span>
          <div className="op-me-t">
            <b title={email ?? ""}>{email}</b>
            <span>
              Operator · <a href="/ustaw-haslo">hasło</a>
            </span>
          </div>
          <form action="/api/wyloguj" method="post">
            <input type="hidden" name="back" value="/logowanie" />
            <button type="submit" title="Wyloguj" aria-label="Wyloguj">
              <IcOut />
            </button>
          </form>
        </div>
      </aside>
      <div className="op-main">
        <header className="op-top">
          <label htmlFor="op-menu" className="op-burger" aria-label="Menu">
            <IcMenu />
          </label>
          <form className="op-search" action="/admin/klienci" method="get" role="search">
            <IcSearch />
            <input name="q" type="search" placeholder="Szukaj klienta: domena, e-mail, telefon" aria-label="Szukaj klienta" />
          </form>
          <div className="op-top-r">
            <a className="op-btn-o op-hide-sm" href="/" target="_blank" rel="noopener">
              <IcExt />
              Strona serwisu
            </a>
          </div>
        </header>
        <main className="op-content">
          {!operators().length && !isProd && (
            <p className="op-test">
              Tryb lokalny: lista operatorów (STRONY_OPERATORS) jest pusta, więc każdy zalogowany widzi ten panel. Na serwerze trzeba ją ustawić.
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
