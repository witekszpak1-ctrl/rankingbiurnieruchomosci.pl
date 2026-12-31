import Link from "next/link";

import { PortalAdminLink, PortalFrame } from "@/components/portal/PortalFrame";
import { DomainStatus, FirmStatus, Pager, ReadOnlyNote } from "@/components/portal/parts";
import { type SP } from "@/components/Notice";
import { Card, DataTable, Pill } from "@/components/ui/ui";
import { formatDate } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { safely } from "@/lib/master-repo";
import { FIRM_STATUS_LABEL, FIRM_STATUSES, listHref, pageCount, parseFirmFilters, PORTAL_PAGE_SIZE } from "@/lib/portal-detail";
import { listingsWithOwner } from "@/lib/zgloszenia-repo";
import { loadFirmCities, loadFirms, MIGRATION_0007_HINT } from "@/lib/portal-detail-repo";

export const metadata = { title: "Firmy portalu" };
export const dynamic = "force-dynamic";

export default async function PortalFirms({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  const f = parseFirmFilters(await searchParams);
  const me = await requireAdmin(`/admin/portale/${slug}/firmy`);
  const base = `/admin/portale/${slug}/firmy`;
  return (
    <PortalFrame me={me} slug={slug} tab="firmy">
      {async (portal) => {
        const res = await safely(async () => ({ firms: await loadFirms(slug, f), cities: await loadFirmCities(slug) }));
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_0007_HINT}</p>;
        const { firms, cities } = res.value;
        const withOwner = await safely(() => listingsWithOwner(firms.rows.map((r) => r.listingId)));
        const pages = pageCount(firms.total);
        const href = (p: number) => listHref(base, { status: f.status, miasto: f.city, q: f.q, strona: p });
        return (
          <>
            <ReadOnlyNote />
            <form method="get" action={base} className="filters">
              <label>Status firmy
                <select name="status" defaultValue={f.status}>
                  <option value="">wszystkie</option>
                  {FIRM_STATUSES.map((s) => <option key={s} value={s}>{FIRM_STATUS_LABEL[s]}</option>)}
                </select>
              </label>
              <label>Miasto
                <select name="miasto" defaultValue={f.city}>
                  <option value="">wszystkie</option>
                  {cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </label>
              <label>Nazwa zawiera
                <input name="q" defaultValue={f.q} maxLength={80} />
              </label>
              <button type="submit">Filtruj</button>
              {f.status || f.city || f.q ? <Link href={base} className="btn ghost">Wyczyść</Link> : null}
            </form>
            <Card flush title={`Firmy (${formatInt(firms.total)})`} sub={`Strona ${f.page + 1} z ${pages} (po ${PORTAL_PAGE_SIZE}). Najnowsze na górze.`}
              actions={<PortalAdminLink portalUrl={portal.url} path="/firms">Lista w panelu portalu</PortalAdminLink>}>
              <DataTable
                columns={[
                  { header: "Firma", cell: (r: (typeof firms.rows)[number]) => <><Link href={`${base}/${r.listingId}`}>{r.firmName}</Link>{r.domainHost ? <div className="muted small">{r.domainHost}</div> : null}{withOwner.ok && withOwner.value.has(r.listingId) ? <div><Pill tone="good">kontakt właściciela</Pill></div> : null}</> },
                  { header: "Miasto", cell: (r) => r.cityName },
                  { header: "Wpis", cell: (r) => <FirmStatus status={r.status} /> },
                  { header: "Domena", cell: (r) => <DomainStatus status={r.domainStatus} /> },
                  { header: "Wynik", num: true, cell: (r) => r.domainScore ?? "-" },
                  { header: "Opis", cell: (r) => (r.hasDescription ? "jest" : "brak") },
                  { header: "Fakty", num: true, cell: (r) => r.factsCount },
                  { header: "Ceny", num: true, cell: (r) => r.pricesCount },
                  { header: "Ocena Google", num: true, cell: (r) => (r.googleRating === null ? "-" : `${r.googleRating.toFixed(1).replace(".", ",")} (${r.googleRatingCount ?? 0})`) },
                  { header: "Dodana", cell: (r) => formatDate(r.createdAt) },
                  { header: "Aktualizacja", cell: (r) => formatDate(r.updatedAt) },
                ]}
                rows={firms.rows}
                rowKey={(r) => r.listingId}
                empty="Brak firm dla tych filtrów."
              />
            </Card>
            <Pager page={f.page} pages={pages} href={href} />
          </>
        );
      }}
    </PortalFrame>
  );
}
