import Link from "next/link";

import { setCityQueueAction } from "@/app/admin/actions";
import { PortalFrame } from "@/components/portal/PortalFrame";
import { ReadOnlyNote } from "@/components/portal/parts";
import { Notice, one, type SP } from "@/components/Notice";
import { Card, DataTable, Pill, StatTile } from "@/components/ui/ui";
import { formatDate } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { safely } from "@/lib/master-repo";
import { listHref } from "@/lib/portal-detail";
import { loadCityProgress, MIGRATION_0007_HINT } from "@/lib/portal-detail-repo";

export const metadata = { title: "Miasta portalu" };
export const dynamic = "force-dynamic";

export default async function PortalCities({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  const sp = await searchParams;
  const q = (one(sp.q) ?? "").trim().toLowerCase().slice(0, 60);
  const me = await requireAdmin(`/admin/portale/${slug}/miasta`);
  const base = `/admin/portale/${slug}/miasta`;
  return (
    <PortalFrame me={me} slug={slug} tab="miasta">
      {async () => {
        const res = await safely(() => loadCityProgress(slug));
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_0007_HINT}</p>;
        const all = res.value;
        const cities = q ? all.filter((c) => c.name.toLowerCase().includes(q)) : all;
        const searched = all.filter((c) => c.lastSearchedAt).length;
        const withFirms = all.filter((c) => c.published > 0).length;
        const queue = all.filter((c) => c.searchEnabled && !c.lastSearchedAt);
        return (
          <>
            <Notice error={one(sp.error)} ok={one(sp.ok)} />
            <ReadOnlyNote>Kolejka miast robota tej branży. „Następne” stawia miasto na początku kolejki, „Dokładnie” zleca szukanie po dzielnicach.</ReadOnlyNote>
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
            <form action={setCityQueueAction} className="filters">
              <input type="hidden" name="slug" value={slug} />
              <label>Nowe miasto<input name="name" required minLength={2} maxLength={60} /></label>
              <button name="action" value="add">Dodaj miasto</button>
            </form>
            <Card flush title={`Miasta (${formatInt(cities.length)})`}>
              <DataTable
                columns={[
                  { header: "Miasto", cell: (c: (typeof cities)[number]) => <><Link href={`${base}/${c.slug}`}>{c.name}</Link>{c.deepRequestedAt ? <> <Pill tone="warn">zlecone</Pill></> : c.deep ? <> <Pill tone="neutral">dokładne</Pill></> : null}</> },
                  { header: "Firm w katalogu", num: true, cell: (c) => c.published },
                  { header: "W przygotowaniu", num: true, cell: (c) => c.preparing || "-" },
                  { header: "Stron", num: true, cell: (c) => c.found || "-" },
                  { header: "Szukano", cell: (c) => (c.lastSearchedAt ? formatDate(c.lastSearchedAt) : "jeszcze nie") },
                  { header: "Status", cell: (c) => <Pill tone={c.searchEnabled ? "good" : "neutral"}>{c.searchEnabled ? "włączone" : "wyłączone"}</Pill> },
                  { header: "Zmień", cell: (c) => (
                    <form action={setCityQueueAction} className="decide">
                      <input type="hidden" name="slug" value={slug} />
                      <input type="hidden" name="item" value={c.cityId} />
                      <input type="hidden" name="back" value={listHref(base, { q })} />
                      <button className="btn ghost sm" name="action" value="next">Następne</button>
                      <button className="btn ghost sm" name="action" value="deep">Dokładnie</button>
                      <button className="btn ghost sm" name="action" value={c.searchEnabled ? "disable" : "enable"}>{c.searchEnabled ? "Wyłącz" : "Włącz"}</button>
                    </form>
                  ) },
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
