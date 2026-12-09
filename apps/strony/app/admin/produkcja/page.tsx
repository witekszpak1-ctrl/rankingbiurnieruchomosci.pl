import { OpHead } from "@/components/admin/parts";
import { mailReady, siteUrl } from "@/lib/config";
import { mails } from "@/lib/mail";
import { loadSettings } from "@/lib/settings";
import { AUTO_DAILY_LIMIT, outreachConfig } from "@/lib/wysylka";
import { requireOperator } from "@/lib/panel";
import { productionList, type ProdStage } from "@/lib/produkcja";
import { formatDate } from "@/lib/text";

const STAGE: Record<ProdStage, [string, string]> = {
  analiza: ["w produkcji: analiza", "ui-pill-info"],
  strona: ["w produkcji: strona", "ui-pill-info"],
  gotowa: ["gotowa", "ui-pill-ok"],
  blad: ["błąd", "ui-pill-bad"],
};

const ago = (ms: number) => {
  const m = Math.round((Date.now() - ms) / 60_000);
  return m < 1 ? "przed chwilą" : m < 60 ? `${m} min temu` : formatDate(new Date(ms));
};

/** Strony w produkcji: co się teraz robi, na jakim etapie, i strony zrobione w ostatnim tygodniu. Odświeża się sama. */
const INFO: Record<string, string> = {
  wyslano: "Mail z linkiem poszedł do firmy.",
  "auto-wl": "Automat włączony: firma dostanie maila z linkiem zaraz po zrobieniu strony.",
  "auto-wyl": "Automat wyłączony: maile idą tylko po Twojej akceptacji.",
};

const MAIL_PILL: Record<string, [string, string]> = {
  wyslany: ["wysłany", "ui-pill-ok"],
  czeka: ["czeka na akceptację", "ui-pill-info"],
  blad: ["nie poszedł", "ui-pill-bad"],
  brak: ["brak maila", "ui-pill-bad"],
};

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function AdminProdukcja({ searchParams }: Props) {
  await requireOperator();
  await loadSettings();
  const q = await searchParams;
  const [rows, cfg] = await Promise.all([productionList(7), outreachConfig()]);
  const smtp = mailReady();
  const sample = mails.siteForFirm("biuro@przyklad.pl", "Biuro Przykład", "Gdańsk", "https://flyilo.com/s/biuro-przyklad", 14, "https://flyilo.com/wypisz?...");
  const running = rows.filter((r) => r.stage === "analiza" || r.stage === "strona").length;
  return (
    <>
      {running > 0 && <meta httpEquiv="refresh" content="15" />}
      <OpHead
        title={`W produkcji (${running})`}
        desc="Strony, które się teraz robią (najpierw pełna analiza starej strony, potem treść, wygląd i oferty), oraz zrobione w ostatnich 7 dniach. Lista odświeża się sama co 15 sekund, gdy coś trwa."
      />
      {q.info && <div className="op-card">{q.info === "nie" ? `Mail nie poszedł: ${q.powod ?? ""}` : (INFO[q.info] ?? "")}</div>}
      <div className="op-card">
        <b>Mail do firm z linkiem do nowej strony</b>
        <div className="ui-small" style={{ margin: "6px 0 10px" }}>
          Poczta: {smtp ? "działa" : "NIE jest ustawiona (Ustawienia, SMTP) - nic nie wyjdzie"}. Automat:{" "}
          <b>{cfg.auto ? "WŁĄCZONY" : "wyłączony"}</b>
          {cfg.auto ? ` - firma dostaje maila zaraz po zrobieniu strony (tylko strony AI, najwyżej ${AUTO_DAILY_LIMIT} na dobę, bez wypisanych).` : " - maile idą tylko po kliknięciu „Akceptuję, wyślij” przy stronie."}
        </div>
        <form method="post" action="/api/admin/wysylka" style={{ display: "inline" }}>
          <button className="ui-btn-o" name="action" value={cfg.auto ? "auto:off" : "auto:on"} type="submit">
            {cfg.auto ? "Wyłącz automat" : "Włącz automat"}
          </button>
        </form>
        <details style={{ marginTop: 10 }}>
          <summary className="ui-small">Treść maila (przykład)</summary>
          <pre className="ui-small" style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{`Temat: ${sample.subject}\n\n${sample.text}`}</pre>
        </details>
      </div>
      <div className="op-card op-flush">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Firma</th>
                <th>Etap</th>
                <th>Co się dzieje</th>
                <th>Start</th>
                <th>Oferty</th>
                <th>Mail do firmy</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.analysisId}>
                  <td>
                    <b>{r.name}</b>
                    <div className="ui-small">
                      {[r.city, r.domain].filter(Boolean).join(" · ")}
                      {r.fromBase ? " · z bazy" : ""}
                    </div>
                  </td>
                  <td>
                    <span className={`ui-pill ${STAGE[r.stage][1]}`}>{STAGE[r.stage][0]}</span>
                  </td>
                  <td className="ui-small" style={{ maxWidth: 320 }}>
                    {r.error ?? r.step}
                    {r.design && <div className="ui-muted">wygląd: {r.design}</div>}
                  </td>
                  <td className="ui-small">{ago(r.startedAt)}</td>
                  <td className="ui-small">{r.offers ?? "-"}</td>
                  <td className="ui-small" style={{ maxWidth: 220 }}>
                    {r.mail ? (
                      <>
                        <span className={`ui-pill ${MAIL_PILL[r.mail.state][1]}`}>{MAIL_PILL[r.mail.state][0]}</span>
                        {r.mail.at && <div className="ui-muted">{ago(r.mail.at)}{r.mail.by === "auto" ? ", automat" : ""}</div>}
                        {r.mail.note && <div className="ui-muted">{r.mail.note}</div>}
                        {r.mail.state === "wyslany" && (
                          <div className="ui-muted" title="Kliknięcia linków w mailu. Otwarcia są przybliżone (obrazki bywają blokowane albo pobierane przez serwer poczty).">
                            {r.mail.clicks && (r.mail.clicks.strona || r.mail.clicks.panel)
                              ? `kliknięcia: strona ${r.mail.clicks.strona}, panel ${r.mail.clicks.panel}${r.mail.clicks.last ? `, ostatnio ${ago(r.mail.clicks.last)}` : ""}`
                              : "jeszcze bez kliknięć"}
                            {r.mail.clicks?.otwarcia ? ` · otwarcia ${r.mail.clicks.otwarcia}` : ""}
                          </div>
                        )}
                        {r.stage === "gotowa" && (r.mail.state === "czeka" || r.mail.state === "blad") && (
                          <form method="post" action="/api/admin/wysylka" style={{ marginTop: 6 }}>
                            <button className="ui-btn-o" name="action" value={`wyslij:${r.analysisId}`} type="submit">
                              Akceptuję, wyślij
                            </button>
                          </form>
                        )}
                      </>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {r.slug && (
                      <a className="ui-btn-o" href={siteUrl("", r.slug)} target="_blank" rel="noopener">
                        Strona
                      </a>
                    )}{" "}
                    <a className="ui-btn-o" href={`/analiza/${r.analysisId}`} target="_blank" rel="noopener">
                      Raport
                    </a>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={7} className="ui-muted">
                    Nic się teraz nie robi. Stronę zlecisz w zakładce Baza z rankingu przyciskiem „Zrób stronę”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
