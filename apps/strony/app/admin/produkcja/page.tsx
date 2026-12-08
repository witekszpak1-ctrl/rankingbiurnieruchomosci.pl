import { OpHead } from "@/components/admin/parts";
import { siteUrl } from "@/lib/config";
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
export default async function AdminProdukcja() {
  await requireOperator();
  const rows = await productionList(7);
  const running = rows.filter((r) => r.stage === "analiza" || r.stage === "strona").length;
  return (
    <>
      {running > 0 && <meta httpEquiv="refresh" content="15" />}
      <OpHead
        title={`W produkcji (${running})`}
        desc="Strony, które się teraz robią (najpierw pełna analiza starej strony, potem treść, wygląd i oferty), oraz zrobione w ostatnich 7 dniach. Lista odświeża się sama co 15 sekund, gdy coś trwa."
      />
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
                  <td colSpan={6} className="ui-muted">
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
