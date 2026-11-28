import Link from "next/link";
import { notFound } from "next/navigation";

import { PortalAdminLink, PortalFrame } from "@/components/portal/PortalFrame";
import { classificationLabel, DomainStatus, FirmStatus, ReadOnlyNote } from "@/components/portal/parts";
import { Card, DataTable, StatTile } from "@/components/ui/ui";
import { formatDate } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { safely } from "@/lib/master-repo";
import { loadCityDomains, loadCityFirms, loadCityProgress, MIGRATION_0007_HINT } from "@/lib/portal-detail-repo";

export const dynamic = "force-dynamic";

export default async function PortalCity({ params }: { params: Promise<{ slug: string; city: string }> }) {
  const { slug, city: citySlug } = await params;
  const me = await requireAdmin(`/admin/portale/${slug}/miasta/${citySlug}`);
  if (!/^[a-z0-9-]{1,60}$/.test(citySlug)) notFound();
  const base = `/admin/portale/${slug}`;
  return (
    <PortalFrame me={me} slug={slug} tab="miasta" eyebrowExtra={<> / <Link href={`${base}/miasta`}>Miasta</Link></>}>
      {async (portal) => {
        const res = await safely(async () => {
          const progress = (await loadCityProgress(slug)).find((c) => c.slug === citySlug) ?? null;
          const firms = await loadCityFirms(slug, citySlug);
          const domains = progress ? await loadCityDomains(slug, progress.name) : [];
          return { progress, firms, domains };
        });
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_0007_HINT}</p>;
        const { progress, firms, domains } = res.value;
        if (!progress && firms.length === 0) notFound();
        const name = progress?.name ?? firms[0]?.cityName ?? citySlug;
        return (
          <>
            <ReadOnlyNote />
            <h2 className="sec" style={{ marginTop: 0 }}>{name}</h2>
            <p><PortalAdminLink portalUrl={portal.url} path="/cities">Miasta w panelu portalu</PortalAdminLink></p>
            <div className="g4">
              <StatTile label="Firm w katalogu" value={formatInt(progress?.published ?? firms.filter((f) => f.status === "published").length)} />
              <StatTile label="W przygotowaniu" value={formatInt(progress?.preparing ?? 0)} />
              <StatTile label="Znalezione strony" value={formatInt(progress?.found ?? domains.length)} />
              <StatTile label="Ostatnie szukanie" value={progress?.lastSearchedAt ? formatDate(progress.lastSearchedAt) : "jeszcze nie"} note={progress ? (progress.searchEnabled ? "szukanie włączone" : "szukanie wyłączone") : undefined} />
            </div>
            <Card flush className="mt-16" title={`Firmy w mieście (${firms.length})`}>
              <DataTable
                columns={[
                  { header: "Firma", cell: (r: (typeof firms)[number]) => <Link href={`${base}/firmy/${r.listingId}`}>{r.firmName}</Link> },
                  { header: "Wpis", cell: (r) => <FirmStatus status={r.status} /> },
                  { header: "Domena", cell: (r) => <>{r.domainHost ?? "-"} <DomainStatus status={r.domainStatus} /></> },
                  { header: "Dodana", cell: (r) => formatDate(r.createdAt) },
                ]}
                rows={firms}
                rowKey={(r) => r.listingId}
                empty="Brak firm w tym mieście."
              />
            </Card>
            <Card flush className="mt-16" title={`Znalezione strony z tego miasta (${domains.length})`} sub="Do 100 najnowszych">
              <DataTable
                columns={[
                  { header: "Domena", cell: (r: (typeof domains)[number]) => r.host },
                  { header: "Klasyfikacja", cell: (r) => classificationLabel(r.classification) },
                  { header: "Weryfikacja", cell: (r) => <DomainStatus status={r.verificationStatus} /> },
                  { header: "Znaleziona", cell: (r) => formatDate(r.firstSeenAt) },
                ]}
                rows={domains}
                rowKey={(r) => r.domainId}
                empty="Brak stron."
              />
            </Card>
          </>
        );
      }}
    </PortalFrame>
  );
}
