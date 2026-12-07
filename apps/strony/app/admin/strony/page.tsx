import { OpHead } from "@/components/admin/parts";
import { siteUrl } from "@/lib/config";
import { requireOperator } from "@/lib/panel";
import { listDemoSites } from "@/lib/sites";
import { listStoredSites } from "@/lib/store";
import { clip, formatDate } from "@/lib/text";

/** Strony klientów zrobione przez generator i strony demo. Operator może otworzyć każdy panel. */
export default async function AdminStrony() {
  await requireOperator();
  const sites = await listStoredSites();
  return (
    <>
      <OpHead title={`Strony klientów (${sites.length})`} desc="Strony zrobione przez generator. Z każdej możesz wejść na stronę, do panelu klienta i do raportu z analizy." />
      <div className="op-card op-flush">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Kiedy</th>
                <th>Firma</th>
                <th>Właściciel</th>
                <th>Stan</th>
                <th>Uwagi generatora</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sites.map((s) => {
                const url = siteUrl("", s.site.slug);
                return (
                  <tr key={s.site.slug}>
                    <td className="ui-small">{formatDate(new Date(s.createdAt))}</td>
                    <td>
                      <b>{s.site.company.name}</b>
                      <div className="ui-small">
                        {s.site.slug} · {s.site.theme.look} · {s.source === "ai" ? "AI" : "szablon"}
                      </div>
                    </td>
                    <td className="ui-small">{s.ownerEmail}</td>
                    <td>
                      <span className={`ui-pill ${s.site.status === "kupiona" ? "ui-pill-ok" : ""}`}>{s.site.status === "kupiona" ? "opłacona" : "podgląd"}</span>
                    </td>
                    <td className="ui-small" style={{ maxWidth: 280 }}>
                      {s.notes ? clip(s.notes, 200) : "-"}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <a className="ui-btn-o" href={url}>
                        Strona
                      </a>{" "}
                      <a className="ui-btn-o" href={`${url}/panel`}>
                        Panel
                      </a>
                      {s.analysisId && (
                        <>
                          {" "}
                          <a className="ui-btn-o" href={`/analiza/${s.analysisId}`}>
                            Raport
                          </a>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!sites.length && (
                <tr>
                  <td colSpan={6} className="ui-muted">
                    Jeszcze nie ma stron klientów.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="op-card" style={{ marginTop: 16 }}>
        <div className="op-card-h">
          <h2>Strony demo (przykłady na landingu)</h2>
        </div>
        <p style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {listDemoSites().map((s) => (
            <a key={s.slug} className="ui-btn-o" href={`/s/${s.slug}`}>
              {s.company.name}
            </a>
          ))}
        </p>
      </div>
    </>
  );
}
