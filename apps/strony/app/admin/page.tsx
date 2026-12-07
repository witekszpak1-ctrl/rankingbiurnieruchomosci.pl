import { IcBoard, IcChat, IcCoins, IcGlobe, IcScan } from "@/components/admin/icons";
import { ago, Avatar, OpHead, Tag } from "@/components/admin/parts";
import { aiReady, liteScrapeKey, mailReady, pagespeedKey, scrapersReady, stripeReady, stripeWebhookReady } from "@/lib/config";
import { countByStage, listProspects, STAGES } from "@/lib/crm";
import { storageHealth } from "@/lib/db";
import { requireOperator } from "@/lib/panel";
import { countAnalyses, countLeads, countStoredSites, listOrders, listPayments, ORDER_KINDS } from "@/lib/store";
import { clip } from "@/lib/text";

const stageOf = (id: string) => STAGES.find((s) => s.id === id) ?? STAGES[0];

/** Pulpit operatora: liczby z danych serwisu, lejek klientów, ostatnia aktywność, pytania do obsługi i stan systemu. */
export default async function AdminHome() {
  await requireOperator();
  const day = Date.now() - 24 * 3600_000;
  const week = Date.now() - 7 * 24 * 3600_000;
  const [aDay, aAll, sDay, sAll, leadsWeek, orders, payments, health, prospects] = await Promise.all([
    countAnalyses(day),
    countAnalyses(),
    countStoredSites(day),
    countStoredSites(),
    countLeads({ since: week }),
    listOrders(),
    listPayments(),
    storageHealth(),
    listProspects(),
  ]);
  const funnel = countByStage(prospects);
  const maxStage = Math.max(1, ...Object.values(funnel));
  const open = orders.filter((o) => (o.status ?? "nowe") !== "zalatwione");
  const fresh = orders.filter((o) => (o.status ?? "nowe") === "nowe").length;
  const paid = payments.filter((p) => p.status === "oplacona" && !p.simulated);
  const paidTest = payments.filter((p) => p.status === "oplacona" && p.simulated).length;
  const revenue = paid.reduce((s, p) => s + p.amount, 0) / 100;
  const withContact = prospects.filter((p) => p.email).length;
  const bySlug = new Map(prospects.filter((p) => p.slug).map((p) => [p.slug!, p]));
  const kind = (k: string) => ORDER_KINDS.find((x) => x.id === k)?.label ?? k;
  const system = [
    { ok: health.ok, label: "Zapis danych", state: health.ok ? (health.name === "postgres" ? "baza Postgres" : "plik na dysku") : "nie działa" },
    { ok: aiReady(), label: "AI (Claude)", state: aiReady() ? "działa" : "brak klucza" },
    { ok: scrapersReady(), label: "Skrapery", state: liteScrapeKey() ? "LiteScrape" : scrapersReady() ? "tylko Serper" : "brak klucza" },
    { ok: Boolean(pagespeedKey()), label: "Google PageSpeed", state: pagespeedKey() ? "z kluczem" : "bez klucza" },
    { ok: mailReady(), label: "Poczta", state: mailReady() ? "SMTP" : "tryb testowy" },
    { ok: stripeReady() && stripeWebhookReady(), label: "Płatności", state: stripeReady() ? (stripeWebhookReady() ? "Stripe" : "bez webhooka") : "tryb testowy" },
  ];
  const today = new Date().toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Warsaw" });

  return (
    <>
      <OpHead title="Pulpit" desc={`Dziś ${today}. Najważniejsze liczby i to, co czeka na Ciebie.`}>
        <a className="op-btn" href="/admin/klienci">
          <IcBoard /> Otwórz tablicę klientów
        </a>
      </OpHead>

      <div className="op-kpis">
        <div className="op-kpi" style={{ "--tc": "37 99 235" } as React.CSSProperties}>
          <span className="op-kpi-ic">
            <IcScan />
          </span>
          <b>{aDay}</b>
          <span>analiz w ostatniej dobie</span>
          <small>{aAll} razem, z kontaktem: {withContact}</small>
        </div>
        <div className="op-kpi" style={{ "--tc": "6 182 212" } as React.CSSProperties}>
          <span className="op-kpi-ic">
            <IcGlobe />
          </span>
          <b>{sDay}</b>
          <span>nowych stron w ostatniej dobie</span>
          <small>{sAll} razem</small>
        </div>
        <div className="op-kpi" style={{ "--tc": "16 185 129" } as React.CSSProperties}>
          <span className="op-kpi-ic">
            <IcCoins />
          </span>
          <b>{revenue.toLocaleString("pl-PL")} zł</b>
          <span>przychód ({paid.length} {paid.length === 1 ? "płatność" : "płatności"})</span>
          <small>{paidTest ? `testowych płatności: ${paidTest}` : `leadów u klientów w 7 dni: ${leadsWeek}`}</small>
        </div>
        <a className="op-kpi" href="/admin/pytania" style={{ "--tc": fresh ? "239 68 68" : "100 116 139", color: "inherit" } as React.CSSProperties}>
          <span className="op-kpi-ic">
            <IcChat />
          </span>
          <b>{fresh}</b>
          <span>pytań bez odpowiedzi</span>
          <small>otwartych razem: {open.length}</small>
        </a>
      </div>

      <div className="op-g2">
        <section className="op-card">
          <div className="op-card-h">
            <h2>Lejek klientów</h2>
            <a href="/admin/klienci">Tablica</a>
          </div>
          <div className="op-funnel">
            {STAGES.map((s) => (
              <a key={s.id} href={`/admin/klienci?etap=${s.id}`} title={s.hint} style={{ "--tc": s.color, "--w": `${funnel[s.id] ? Math.max(3, (funnel[s.id] / maxStage) * 100) : 0}%` } as React.CSSProperties}>
                <span>{s.label}</span>
                <i />
                <em>{funnel[s.id]}</em>
              </a>
            ))}
          </div>
        </section>

        <section className="op-card">
          <div className="op-card-h">
            <h2>Stan systemu</h2>
            <a href="/admin/ustawienia">Ustawienia i klucze</a>
          </div>
          <div className="op-sys">
            {system.map((s) => (
              <a key={s.label} href="/admin/ustawienia">
                <i className={s.ok ? "on" : ""} />
                {s.label}
                <small>{s.state}</small>
              </a>
            ))}
          </div>
          {!health.ok && <p className="op-msg op-msg-err" style={{ marginTop: 12, marginBottom: 0 }}>{health.error}</p>}
        </section>
      </div>

      <div className="op-g2">
        <section className="op-card op-flush">
          <div className="op-card-h">
            <h2>Ostatnia aktywność</h2>
            <a href="/admin/klienci?widok=lista">Wszyscy</a>
          </div>
          <ul className="op-rows">
            {prospects.slice(0, 7).map((p) => {
              const st = stageOf(p.stage);
              return (
                <li key={p.id}>
                  <Avatar seed={p.domain} text={p.domain} />
                  <div className="op-rows-t">
                    <a href={`/admin/klienci/${p.id}`}>{p.domain}</a>
                    <small>{p.name ? `${p.name}, ${p.email}` : p.email || "bez kontaktu"}</small>
                  </div>
                  <div className="op-rows-r">
                    <Tag color={st.color}>{st.label}</Tag>
                    <div style={{ marginTop: 4 }}>{ago(p.lastAt)}</div>
                  </div>
                </li>
              );
            })}
            {!prospects.length && <li className="op-empty">Jeszcze nikt nie sprawdzał strony.</li>}
          </ul>
        </section>

        <section className="op-card op-flush">
          <div className="op-card-h">
            <h2>Pytania do obsługi</h2>
            <a href="/admin/pytania">Tablica pytań</a>
          </div>
          <ul className="op-rows">
            {open.slice(0, 7).map((o) => {
              const p = bySlug.get(o.slug);
              return (
                <li key={o.id}>
                  <Avatar seed={p?.domain ?? o.slug} text={p?.domain ?? o.slug} />
                  <div className="op-rows-t">
                    <a href={p ? `/admin/klienci/${p.id}` : "/admin/pytania"}>
                      {kind(o.kind)}: {p?.domain ?? o.slug}
                    </a>
                    <small>{clip(o.message || "(bez treści)", 90)}</small>
                  </div>
                  <div className="op-rows-r">
                    {(o.status ?? "nowe") === "nowe" ? <Tag color="239 68 68">nowe</Tag> : <Tag color="245 158 11">w toku</Tag>}
                    <div style={{ marginTop: 4 }}>{ago(o.createdAt)}</div>
                  </div>
                </li>
              );
            })}
            {!open.length && <li className="op-empty">Wszystko załatwione.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
