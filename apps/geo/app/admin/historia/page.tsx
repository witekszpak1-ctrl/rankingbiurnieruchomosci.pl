import { AppShell } from "@/components/shell/AppShell";
import { Card, DataTable, PageHeader } from "@/components/ui/ui";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { safely } from "@/lib/master-repo";
import { auditLabel, type AuditRow, loadAuditLog } from "@/lib/portal-zarzadzanie";

export const metadata = { title: "Historia zmian" };
export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const me = await requireAdmin("/admin/historia");
  const res = await safely(() => loadAuditLog());
  return (
    <AppShell user={me} current="/admin/historia">
      <PageHeader eyebrow="Dane" title="Historia zmian" sub="Kto, co i kiedy zmienił w katalogu: decyzje z panelu i ważne zmiany robota. 200 najnowszych." />
      {!res.ok ? <p className="error" role="alert">Historia będzie dostępna po migracji bazy 0022_zarzadzanie_portalami.sql.</p> : (
        <Card flush>
          <DataTable
            columns={[
              { header: "Kiedy", cell: (r: AuditRow) => formatDateTime(r.at) },
              { header: "Kto", cell: (r) => r.actor },
              { header: "Co", cell: (r) => auditLabel(r.action) },
              { header: "Czego dotyczy", cell: (r) => r.entityName ?? r.entityType ?? "-" },
            ]}
            rows={res.value}
            rowKey={(r) => r.id}
            empty="Brak zmian."
          />
        </Card>
      )}
    </AppShell>
  );
}
