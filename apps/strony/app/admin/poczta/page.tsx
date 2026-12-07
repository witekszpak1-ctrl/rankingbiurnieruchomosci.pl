import { OpHead } from "@/components/admin/parts";
import { mailReady } from "@/lib/config";
import { one, type SearchParams } from "@/lib/page";
import { requireOperator } from "@/lib/panel";
import { getMail, listMails } from "@/lib/store";
import { formatDate } from "@/lib/text";

/** Skrzynka nadawcza: każdy mail serwisu (wysłany przez SMTP albo testowy, gdy poczta nie jest podłączona). */
export default async function AdminPoczta({ searchParams }: { searchParams: SearchParams }) {
  await requireOperator();
  const sp = await searchParams;
  const [list, open] = await Promise.all([listMails(200), getMail(one(sp.id) ?? "")]);
  const pill = (s: string) => <span className={`ui-pill ${s === "wyslany" ? "ui-pill-ok" : s === "blad" ? "ui-pill-bad" : ""}`}>{s === "wyslany" ? "wysłany" : s === "blad" ? "błąd" : "testowy"}</span>;
  return (
    <>
      <OpHead title={`Poczta (${list.length})`} desc="Każdy mail wysłany przez serwis: kody logowania, strona gotowa, płatności i powiadomienia dla nas." />
      {!mailReady() && (
        <p className="op-msg op-msg-info">
          Poczta działa w trybie testowym: maile zapisujemy tutaj, ale nic nie wychodzi. Wpisz dane serwera SMTP i nadawcę w <a href="/admin/ustawienia#k-SMTP_HOST">Ustawieniach</a>, a maile zaczną wychodzić.
        </p>
      )}
      {open && (
        <div className="op-card" style={{ marginBottom: 16 }}>
          <p className="ui-small">
            {formatDate(new Date(open.createdAt))} · do {open.to} · {pill(open.status)}
          </p>
          <h2 className="ui-h2" style={{ fontSize: 20, margin: "8px 0 12px" }}>
            {open.subject}
          </h2>
          <pre className="ui-pre">{open.text}</pre>
          {open.error && <p className="ui-msg ui-msg-err" style={{ marginTop: 12 }}>{open.error}</p>}
        </div>
      )}
      <div className="op-card op-flush">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Kiedy</th>
                <th>Do</th>
                <th>Temat</th>
                <th>Stan</th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id}>
                  <td className="ui-small">{formatDate(new Date(m.createdAt))}</td>
                  <td className="ui-small">{m.to}</td>
                  <td>
                    <a href={`/admin/poczta?id=${m.id}`}>{m.subject}</a>
                  </td>
                  <td>{pill(m.status)}</td>
                </tr>
              ))}
              {!list.length && (
                <tr>
                  <td colSpan={4} className="ui-muted">
                    Brak maili.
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
