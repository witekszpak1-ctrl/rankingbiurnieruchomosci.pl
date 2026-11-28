import Link from "next/link";

import { StageName } from "@/components/automat/StageName";
import { stageLabel } from "@/lib/stages";
import { PortalAdminLink, PortalFrame } from "@/components/portal/PortalFrame";
import { ReadOnlyNote } from "@/components/portal/parts";
import { type SP } from "@/components/Notice";
import { LineChart } from "@/components/ui/LineChart";
import { Card, DataTable, EmptyState, Pill } from "@/components/ui/ui";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt, shortDate } from "@/lib/chart";
import { dailySeries, formatCounts, formatDuration, RUN_STATUS_LABEL, runTone } from "@/lib/master";
import { safely } from "@/lib/master-repo";
import { listHref, parseRunFilters, RUN_DAY_OPTIONS } from "@/lib/portal-detail";
import { loadPortalRuns, loadPortalRunStages, loadPortalSearchDaily, MIGRATION_0007_HINT } from "@/lib/portal-detail-repo";

export const metadata = { title: "Przebiegi robota portalu" };
export const dynamic = "force-dynamic";

export default async function PortalRuns({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  const f = parseRunFilters(await searchParams);
  const me = await requireAdmin(`/admin/portale/${slug}/przebiegi`);
  const base = `/admin/portale/${slug}/przebiegi`;
  return (
    <PortalFrame me={me} slug={slug} tab="przebiegi">
      {async (portal) => {
        const res = await safely(async () => ({ runs: await loadPortalRuns(slug, f), stages: await loadPortalRunStages(slug), search: await loadPortalSearchDaily(slug, 30) }));
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_0007_HINT}</p>;
        const { runs, stages, search } = res.value;
        const failed = runs.filter((r) => r.status === "failed" && r.error);
        const perDay = dailySeries(Object.entries(search.reduce<Record<string, number>>((m, r) => ({ ...m, [r.day]: (m[r.day] ?? 0) + r.queries }), {})).map(([day, value]) => ({ day, value })), new Date(), 30);
        const searchTotal = perDay.reduce((s, p) => s + p.value, 0);
        return (
          <>
            <ReadOnlyNote>Przebiegi robota tylko dla tej branży (przebiegi bez przypisanej branży to nieruchomości). Dane z tabeli przebiegów w bazie.</ReadOnlyNote>
            <form method="get" action={base} className="filters">
              <label>Etap
                <select name="etap" defaultValue={f.stage}>
                  <option value="">wszystkie</option>
                  {stages.map((s) => <option key={s} value={s}>{stageLabel(s)}</option>)}
                </select>
              </label>
              <label>Status
                <select name="status" defaultValue={f.status}>
                  <option value="">wszystkie</option>
                  <option value="ok">ok</option>
                  <option value="failed">błąd</option>
                  <option value="running">w toku</option>
                </select>
              </label>
              <label>Zakres
                <select name="dni" defaultValue={String(f.days)}>
                  {RUN_DAY_OPTIONS.map((d) => <option key={d} value={d}>{d === 1 ? "doba" : `${d} dni`}</option>)}
                </select>
              </label>
              <button type="submit">Pokaż</button>
              {f.stage || f.status || f.days !== 7 ? <Link href={base} className="btn ghost">Wyczyść</Link> : null}
            </form>
            <Card flush title={`Przebiegi (${runs.length})`} sub="Najnowsze na górze, do 300 pozycji" actions={<PortalAdminLink portalUrl={portal.url} path="/runs">Automat w panelu portalu</PortalAdminLink>}>
              <DataTable
                columns={[
                  { header: "Start", cell: (r: (typeof runs)[number]) => formatDateTime(r.startedAt) },
                  { header: "Etap", cell: (r) => <StageName stage={r.stage} /> },
                  { header: "Status", cell: (r) => <Pill tone={runTone(r.status)} dot>{RUN_STATUS_LABEL[r.status] ?? r.status}</Pill> },
                  { header: "Czas", cell: (r) => formatDuration(r.startedAt, r.finishedAt) },
                  { header: "Liczniki", cell: (r) => <span className="small">{formatCounts(r.counts)}</span> },
                  { header: "Koszt", num: true, cell: (r) => (r.costUsd > 0 ? `${r.costUsd.toFixed(4).replace(".", ",")} USD` : "-") },
                ]}
                rows={runs}
                rowKey={(r) => r.id}
                empty="Brak przebiegów w tym zakresie."
              />
            </Card>
            <Card flush className="mt-16" title="Błędy robota" sub="Nieudane przebiegi z treścią błędu (z wybranego zakresu)">
              <DataTable
                columns={[
                  { header: "Start", cell: (r: (typeof failed)[number]) => formatDateTime(r.startedAt) },
                  { header: "Etap", cell: (r) => <StageName stage={r.stage} /> },
                  { header: "Błąd", cell: (r) => <span className="small">{r.error}</span> },
                ]}
                rows={failed}
                rowKey={(r) => r.id}
                empty="Brak błędów w tym zakresie."
              />
            </Card>
            <Card className="mt-16" title="Wyszukiwania dziennie" sub={`Ostatnie 30 dni, razem ${formatInt(searchTotal)}`}>
              {searchTotal > 0 ? (
                <LineChart ariaLabel="Liczba wyszukiwań robota na dzień w ostatnich 30 dniach" format="int" yLabel="Wyszukiwania na dzień" points={perDay.map((p) => ({ date: p.day, value: p.value, title: `${shortDate(p.day)}: ${p.value}` }))} />
              ) : (
                <EmptyState icon="pulse" title="Brak wyszukiwań tej branży w ostatnich 30 dniach" />
              )}
            </Card>
          </>
        );
      }}
    </PortalFrame>
  );
}
