import Link from "next/link";

import { PortalAdminLink, PortalFrame } from "@/components/portal/PortalFrame";
import { ReadOnlyNote, SubmissionStatus } from "@/components/portal/parts";
import { type SP, one } from "@/components/Notice";
import { Card, DataTable, StatTile } from "@/components/ui/ui";
import { formatDate, formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { safely } from "@/lib/master-repo";
import {
  CLAIM_STATUSES, CLAIM_WANTS_LABEL, LEAD_STATUSES, LEAD_TOPIC_LABEL, listHref, parseStatusFilter, REQUEST_KIND_LABEL, REQUEST_STATUSES,
  SUBMISSION_STATUS_LABEL, type SubmissionKind,
} from "@/lib/portal-detail";
import { loadSubmissionCounts, loadSubmissions, MIGRATION_0007_HINT, type SubmissionCount } from "@/lib/portal-detail-repo";

export const metadata = { title: "Zgłoszenia portalu" };
export const dynamic = "force-dynamic";

const TYPES: { key: string; kind: SubmissionKind; label: string; panel: string; statuses: readonly string[]; kindLabel: Record<string, string>; kindHeader: string }[] = [
  { key: "zapytania", kind: "leads", label: "Zapytania klientów", panel: "/leads", statuses: LEAD_STATUSES, kindLabel: LEAD_TOPIC_LABEL, kindHeader: "Temat" },
  { key: "wlasciciele", kind: "claims", label: "Zgłoszenia właścicieli", panel: "/claims", statuses: CLAIM_STATUSES, kindLabel: CLAIM_WANTS_LABEL, kindHeader: "Czego dotyczy" },
  { key: "wiadomosci", kind: "requests", label: "Wiadomości od firm", panel: "/requests", statuses: REQUEST_STATUSES, kindLabel: REQUEST_KIND_LABEL, kindHeader: "Rodzaj" },
];

const sumN = (rows: SubmissionCount[], status?: string) => rows.filter((r) => !status || r.status === status).reduce((s, r) => s + r.n, 0);

export default async function PortalSubmissions({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  const sp = await searchParams;
  const typeKey = one(sp.typ);
  const type = TYPES.find((t) => t.key === typeKey) ?? TYPES[0];
  const { status } = parseStatusFilter(sp, type.statuses);
  const me = await requireAdmin(`/admin/portale/${slug}/zgloszenia`);
  const base = `/admin/portale/${slug}/zgloszenia`;
  return (
    <PortalFrame me={me} slug={slug} tab="zgloszenia">
      {async (portal) => {
        const res = await safely(async () => ({
          counts: Object.fromEntries(await Promise.all(TYPES.map(async (t) => [t.kind, await loadSubmissionCounts(t.kind, slug)] as const))) as Record<SubmissionKind, SubmissionCount[]>,
          rows: await loadSubmissions(type.kind, slug, status),
        }));
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_0007_HINT}</p>;
        const { counts, rows } = res.value;
        return (
          <>
            <ReadOnlyNote>Tylko liczby, statusy, daty i firma. Imion, adresów e-mail, telefonów i treści wiadomości tu nie pokazujemy: odpowiadasz i zmieniasz statusy w panelu portalu.</ReadOnlyNote>
            <div className="g4">
              {TYPES.map((t) => (
                <StatTile key={t.key} label={t.label} value={formatInt(sumN(counts[t.kind]))} note={`nowych: ${formatInt(sumN(counts[t.kind], "new"))}, z 30 dni: ${formatInt(counts[t.kind].reduce((s, r) => s + r.n30, 0))}`} href={listHref(base, { typ: t.key })} />
              ))}
            </div>
            <nav className="ptabs mt-16" aria-label="Rodzaj zgłoszeń">
              {TYPES.map((t) => <Link key={t.key} href={listHref(base, { typ: t.key })} aria-current={t.key === type.key ? "page" : undefined}>{t.label}</Link>)}
            </nav>
            <div className="chips" style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "0 0 14px" }}>
              <Link className={status ? "btn ghost sm" : "btn sm"} href={listHref(base, { typ: type.key })}>wszystkie ({formatInt(sumN(counts[type.kind]))})</Link>
              {type.statuses.map((s) => (
                <Link key={s} className={status === s ? "btn sm" : "btn ghost sm"} href={listHref(base, { typ: type.key, status: s })}>{SUBMISSION_STATUS_LABEL[s] ?? s} ({formatInt(sumN(counts[type.kind], s))})</Link>
              ))}
            </div>
            <Card flush title={`${type.label} (${rows.length})`} sub="Najpierw nowe, potem najświeższe, do 200 pozycji"
              actions={<PortalAdminLink portalUrl={portal.url} path={type.panel}>{type.label} w panelu portalu</PortalAdminLink>}>
              <DataTable
                columns={[
                  { header: "Data", cell: (r: (typeof rows)[number]) => formatDateTime(r.createdAt) },
                  { header: type.kindHeader, cell: (r) => type.kindLabel[r.kind] ?? r.kind },
                  { header: "Firma", cell: (r) => (r.listingId ? <Link href={`/admin/portale/${slug}/firmy/${r.listingId}`}>{r.firmName}</Link> : (r.firmName ?? "-")) },
                  { header: "Miasto", cell: (r) => r.cityName ?? "-" },
                  { header: "Status", cell: (r) => <SubmissionStatus status={r.status} /> },
                  { header: "Obsłużone", cell: (r) => formatDate(r.handledAt) },
                ]}
                rows={rows}
                rowKey={(r) => r.id}
                empty="Brak zgłoszeń."
              />
            </Card>
            {type.kind === "requests" ? <p className="muted small">Wiadomości od firm nie mają powiązania z wpisem, więc przypisujemy je do branży po numerze NIP firmy z katalogu; bez rozpoznanego NIP trafiają do nieruchomości.</p> : null}
          </>
        );
      }}
    </PortalFrame>
  );
}
