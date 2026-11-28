import { AppShell } from "@/components/shell/AppShell";
import { Card, PageHeader } from "@/components/ui/ui";
import { listWaitlist } from "@/lib/admin-repo";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Lista oczekujących" };
export const dynamic = "force-dynamic";

export default async function AdminWaitlist() {
  const me = await requireAdmin("/admin/lista");
  const { rows, total } = await listWaitlist();
  return (
    <AppShell user={me} current="/admin/lista">
      <PageHeader eyebrow="Administracja" title="Lista oczekujących" sub="Osoby, które zostawiły adres e-mail w formularzu na stronie GeoTrace, żeby dostać wiadomość o pakietach płatnych. Dane z bazy GeoTrace (tabela listy oczekujących)." />
      <p>
        Zapisanych: <b>{total}</b>{" "}
        <a className="btn ghost" href="/admin/lista/export" download>Pobierz CSV</a>
      </p>
      <Card flush className="mt-16"><div className="tw"><table>
        <thead><tr><th>E-mail</th><th>Domena</th><th>Kod partnera</th><th>Data zapisu</th></tr></thead>
        <tbody>
          {rows.length ? rows.map((r) => (
            <tr key={r.email}>
              <td>{r.email}</td>
              <td>{r.domain ?? "-"}</td>
              <td>{r.affiliateCode ?? "-"}</td>
              <td>{formatDateTime(r.createdAt)}</td>
            </tr>
          )) : <tr><td colSpan={4} className="muted">Nikt jeszcze się nie zapisał.</td></tr>}
        </tbody>
      </table></div></Card>
      {total > rows.length ? <p className="muted small">Pokazano {rows.length} najnowszych, pełna lista w pliku CSV.</p> : null}
    </AppShell>
  );
}
