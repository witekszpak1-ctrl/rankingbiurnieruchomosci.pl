import { OpHead } from "@/components/admin/parts";
import { siteUrl } from "@/lib/config";
import { requireOperator } from "@/lib/panel";
import { listAnalyses } from "@/lib/store";
import { clip, formatDate } from "@/lib/text";
import { genPill, statusPill } from "../pills";

/** Wszystkie analizy z landingu: adres, wynik, kontakt klienta, jego życzenia i zrobiona strona. */
export default async function AdminAnalizy() {
  await requireOperator();
  const list = await listAnalyses(300);
  return (
    <>
      <OpHead title={`Analizy stron (${list.length})`} desc="Każde sprawdzenie strony z landingu: wynik, kontakt klienta, jego życzenia i zrobiona strona. Klient ze wszystkim w jednym miejscu jest na tablicy Klienci." />
      <div className="op-card op-flush">
      <div className="ui-table-wrap">
        <table className="ui-table">
          <thead>
            <tr>
              <th>Kiedy</th>
              <th>Strona</th>
              <th>Analiza</th>
              <th>Kontakt</th>
              <th>Życzenia</th>
              <th>Nowa strona</th>
            </tr>
          </thead>
          <tbody>
            {list.map((a) => {
              const bad = a.report?.findings.filter((f) => f.level === "zle").length ?? 0;
              return (
                <tr key={a.id}>
                  <td className="ui-small">{formatDate(new Date(a.createdAt))}</td>
                  <td>
                    <a href={`/analiza/${a.id}`}>{a.domain}</a>
                    <div className="ui-small">{a.branza}</div>
                  </td>
                  <td>
                    {statusPill(a.status)}
                    {a.report && (
                      <div className="ui-small" style={{ marginTop: 4 }}>
                        telefon {a.report.speed.mobile?.performance ?? "-"}/100, problemy: {bad}
                      </div>
                    )}
                    {a.error && <div className="ui-small">{clip(a.error, 80)}</div>}
                  </td>
                  <td>
                    {a.contact ? (
                      <>
                        {a.contact.name || "-"}
                        <div className="ui-small">{a.contact.email}</div>
                        <div className="ui-small">{a.contact.confirmedAt ? "e-mail potwierdzony" : "czeka na kod"}</div>
                      </>
                    ) : (
                      <span className="ui-muted">-</span>
                    )}
                  </td>
                  <td className="ui-small" style={{ maxWidth: 260 }}>
                    {a.contact?.wishes ? clip(a.contact.wishes, 160) : "-"}
                  </td>
                  <td>
                    {genPill(a.gen.status)}
                    {a.gen.slug && (
                      <div className="ui-small" style={{ marginTop: 4 }}>
                        <a href={siteUrl("", a.gen.slug)}>{a.gen.slug}</a> · {a.gen.ai ? "AI" : "szablon"}
                        {a.gen.usage && ` · ${a.gen.usage.input + a.gen.usage.output} tokenów`}
                      </div>
                    )}
                    {a.gen.error && <div className="ui-small">{clip(a.gen.error, 90)}</div>}
                  </td>
                </tr>
              );
            })}
            {!list.length && (
              <tr>
                <td colSpan={6} className="ui-muted">
                  Brak analiz.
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
