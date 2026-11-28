import Link from "next/link";
import { notFound } from "next/navigation";

import { PortalAdminLink, PortalFrame } from "@/components/portal/PortalFrame";
import { ReadOnlyNote } from "@/components/portal/parts";
import { Card, DataTable, StatTile } from "@/components/ui/ui";
import { formatDate } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { safely } from "@/lib/master-repo";
import { OFFERS_PORTALS } from "@/lib/portal-detail";
import { loadOfferFirms, MIGRATION_0007_HINT } from "@/lib/portal-detail-repo";

export const metadata = { title: "Oferty portalu" };
export const dynamic = "force-dynamic";

export default async function PortalOffers({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await requireAdmin(`/admin/portale/${slug}/oferty`);
  if (!OFFERS_PORTALS.includes(slug)) notFound();
  return (
    <PortalFrame me={me} slug={slug} tab="oferty">
      {async (portal) => {
        const res = await safely(() => loadOfferFirms(slug));
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_0007_HINT}</p>;
        const rows = res.value;
        const active = rows.reduce((s, r) => s + r.active, 0);
        const priced = rows.reduce((s, r) => s + r.priced, 0);
        return (
          <>
            <ReadOnlyNote>Oferty ze stron firm (tytuł i link do oferty u firmy). Tu tylko liczby na firmę, bez tytułów ofert.</ReadOnlyNote>
            <div className="g4">
              <StatTile label="Firmy z ofertami" value={formatInt(rows.filter((r) => r.active > 0).length)} note={`sprawdzane strony: ${formatInt(rows.length)}`} />
              <StatTile label="Aktualne oferty" value={formatInt(active)} />
              <StatTile label="Oferty z ceną" value={formatInt(priced)} />
            </div>
            <Card flush className="mt-16" title={`Firmy (${rows.length})`} sub="Najwięcej aktualnych ofert na górze, do 500 firm" actions={<PortalAdminLink portalUrl={portal.url} path="/offers">Oferty w panelu portalu</PortalAdminLink>}>
              <DataTable
                columns={[
                  { header: "Firma", cell: (r: (typeof rows)[number]) => (r.listingId ? <Link href={`/admin/portale/${slug}/firmy/${r.listingId}`}>{r.firmName}</Link> : r.firmName) },
                  { header: "Domena", cell: (r) => r.host },
                  { header: "Miasto", cell: (r) => r.cityName ?? "-" },
                  { header: "Aktualne", num: true, cell: (r) => r.active },
                  { header: "Z ceną", num: true, cell: (r) => r.priced },
                  { header: "Strona sprawdzona", cell: (r) => formatDate(r.checkedAt) },
                  { header: "Ostatnio widziana oferta", cell: (r) => formatDate(r.lastSeenAt) },
                ]}
                rows={rows}
                rowKey={(r) => r.domainId}
                empty="Brak firm z ofertami."
              />
            </Card>
          </>
        );
      }}
    </PortalFrame>
  );
}
