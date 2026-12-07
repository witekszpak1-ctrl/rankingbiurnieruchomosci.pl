import { OpHead } from "@/components/admin/parts";
import { getPlan } from "@/lib/landing";
import { requireOperator } from "@/lib/panel";
import { listPayments } from "@/lib/store";
import { formatDate } from "@/lib/text";
import { payPill } from "../pills";

/** Płatności Stripe (i testowe z trybu lokalnego, oznaczone osobno). */
export default async function AdminPlatnosci() {
  await requireOperator();
  const list = await listPayments();
  return (
    <>
      <OpHead title={`Płatności (${list.length})`} desc="Płatności Stripe za strony i kolejne raty abonamentów. Testowe z trybu lokalnego są oznaczone osobno." />
      <div className="op-card op-flush">
      <div className="ui-table-wrap">
        <table className="ui-table">
          <thead>
            <tr>
              <th>Kiedy</th>
              <th>Strona</th>
              <th>E-mail</th>
              <th>Pakiet</th>
              <th>Kwota</th>
              <th>Stan</th>
              <th>Faktura</th>
            </tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                <td className="ui-small">{formatDate(new Date(p.paidAt ?? p.createdAt))}</td>
                <td>{p.slug}</td>
                <td className="ui-small">{p.email || "-"}</td>
                <td className="ui-small">{p.plan ? `${getPlan(p.plan)?.name ?? p.plan}${p.billing === "abonament" ? ", abonament" : ", jednorazowo"}` : "-"}</td>
                <td>
                  {(p.amount / 100).toLocaleString("pl-PL")} {p.currency.toUpperCase()}
                  {p.billing === "abonament" && <span className="ui-small"> / mies.</span>}
                </td>
                <td>
                  {payPill(p.status)} {p.simulated && <span className="ui-pill">test</span>}
                </td>
                <td className="ui-small">{p.invoiceUrl ? <a href={p.invoiceUrl}>pobierz</a> : "-"}</td>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <td colSpan={7} className="ui-muted">
                  Brak płatności.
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
