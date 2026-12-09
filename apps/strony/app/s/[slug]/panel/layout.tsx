import type { Metadata } from "next";
import { OrderPanel } from "@/components/order/OrderPanel";
import PanelNav from "@/components/panel/PanelNav";
import { DemoBar } from "@/components/site/DemoBar";
import { panelCtx } from "@/lib/panel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Panel admina", robots: { index: false, follow: false } };

/**
 * Panel strony. Demo jest otwarte dla każdego, panel strony klienta widzi tylko właściciel (logowanie kodem z maila)
 * i operator. Na górze pasek podglądu, z boku panel zamówienia z płatnością.
 */
export default async function PanelLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { entry, site, base, email, operator, guest } = await panelCtx(params);
  return (
    <>
      <DemoBar base={base} active="panel" demo={entry.demo} paid={site.status === "kupiona"} />
      <div className="pn">
        <PanelNav base={base} logoText={site.company.logoText} name={site.company.name} />
        <div className="pn-main">
          <div className="pn-top">
            <div>
              <b>Panel admina</b>
              {entry.demo ? (
                <span className="pn-badge">Wersja demo, bez logowania</span>
              ) : guest ? (
                <span className="pn-badge">Podgląd panelu Twojej strony - zapisywanie zmian po zakupie</span>
              ) : (
                <span className="pn-badge">{operator && email !== entry.stored?.ownerEmail ? "Operator" : site.status === "kupiona" ? "Strona opłacona" : "Podgląd do kupienia"}</span>
              )}
            </div>
            <div className="pn-top-actions">
              {email && (
                <form action="/api/wyloguj" method="post">
                  <input type="hidden" name="back" value={entry.demo ? `${base}/panel` : "/logowanie"} />
                  <button className="btn-o" type="submit" title={email}>
                    Wyloguj
                  </button>
                </form>
              )}
              <a className="btn-o" href={`${base}/`}>
                Zobacz stronę
              </a>
            </div>
          </div>
          <div className="pn-content">{children}</div>
        </div>
      </div>
      <OrderPanel site={site} back={`${base}/panel`} demo={entry.demo} plan={entry.stored?.plan} guest={guest} />
    </>
  );
}
