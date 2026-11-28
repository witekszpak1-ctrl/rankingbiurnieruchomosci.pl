import Link from "next/link";

import { PortalAdminLink, PortalFrame } from "@/components/portal/PortalFrame";
import { ReadOnlyNote } from "@/components/portal/parts";
import { type SP, one } from "@/components/Notice";
import { Card, DataTable, Pill, StatTile } from "@/components/ui/ui";
import { formatDate } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { safely } from "@/lib/master-repo";
import { loadCityProgress, MIGRATION_0007_HINT } from "@/lib/portal-detail-repo";

export const metadata = { title: "Miasta portalu" };
export const dynamic = "force-dynamic";

export default async function PortalCities({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  const q = (one((await searchParams).q) ?? "").trim().toLowerCase().slice(0, 60);
  const me = await requireAdmin(`/admin/portale/${slug}/miasta`);
  const base = `/admin/portale/${slug}/miasta`;
  return (
    <PortalFrame me={me} slug={slug} tab="miasta">
      {async (portal) => {
        const res = await safely(() => loadCityProgress(slug));
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_0007_HINT}</p>;
        const all = res.value;
        const cities = q ? all.filter((c) => c.name.toLowerCase().includes(q)) : all;
        const searched = all.filter((c) => c.lastSearchedAt).length;
        const withFirms = all.filter((c) => c.published > 0).length;
        const queue = all.filter((c) => c.searchEnabled && !c.lastSearchedAt);
        return (
          <>
            <ReadOnlyNote>Kolejka miast robota tej branży. Włączanie, wyłączanie i zlecanie dokładnego szukania robisz w panelu portalu.</ReadOnlyNote>
            <div className="g4">
              <StatTile label="Miasta na liście" value={formatInt(all.length)} />
              <StatTile label="Już przeszukane" value={formatInt(searched)} />
              <StatTile label="Z firmami w katalogu" value={formatInt(withFirms)} />
              <StatTile label="Czeka w kolejce" value={formatInt(queue.length)} note={queue[0] ? `następne: ${queue[0].name}` : undefined} />
            </div>
            <form method="get" action={base} className="filters mt-16">
              <label>Szukaj miasta<input name="q" defaultValue={q} maxLength={60} /></label>
              <button type="submit">Szukaj</button>
              {q ? <Link href={base} className="btn ghost">Wyczyść</Link> : null}
            </form>
            <Card flush title={`Miasta (${formatInt(cities.length)})`} actions={<PortalAdminLink portalUrl={portal.url} path="/cities">Miasta w panelu portalu</PortalAdminLink>}>
              <DataTable
                columns={[
                  { header: "Miasto", cell: (c: (typeof cities)[number]) => <><Link href={`${base}/${c.slug}`}>{c.name}</Link>{c.deepRequestedAt ? <> <Pill tone="warn">zlecone</Pill></> : c.deep ? <> <Pill tone="neutral">dokładne</Pill></> : null}</> },
                  { header: "Firm w katalogu", num: true, cell: (c) => c.published },
                  { header: "W przygotowaniu", num: true, cell: (c) => c.preparing || "-" },
                  { header: "Stron", num: true, cell: (c) => c.found || "-" },
                  { header: "Szukano", cell: (c) => (c.lastSearchedAt ? formatDate(c.lastSearchedAt) : "jeszcze nie") },
                  { header: "Status", cell: (c) => <Pill tone={c.searchEnabled ? "good" : "neutral"}>{c.searchEnabled ? "włączone" : "wyłączone"}</Pill> },
                ]}
                rows={cities}
                rowKey={(c) => c.cityId}
                empty="Brak miast na liście tej branży."
              />
            </Card>
          </>
        );
      }}
    </PortalFrame>
  );
}
