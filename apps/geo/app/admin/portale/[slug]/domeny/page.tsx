import Link from "next/link";

import { setDomainDecisionAction } from "@/app/admin/actions";
import { PortalFrame } from "@/components/portal/PortalFrame";
import { classificationLabel, DomainStatus, FirmStatus, Pager, ReadOnlyNote } from "@/components/portal/parts";
import { Notice, one, type SP } from "@/components/Notice";
import { Card, DataTable } from "@/components/ui/ui";
import { formatDate } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { safely } from "@/lib/master-repo";
import { DOMAIN_STATES, listHref, pageCount, parseDomainFilters, PORTAL_PAGE_SIZE } from "@/lib/portal-detail";
import { loadDomainCities, loadDomains, MIGRATION_0007_HINT } from "@/lib/portal-detail-repo";

export const metadata = { title: "Domeny portalu" };
export const dynamic = "force-dynamic";

export default async function PortalDomains({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  const sp = await searchParams;
  const f = parseDomainFilters(sp);
  const me = await requireAdmin(`/admin/portale/${slug}/domeny`);
  const base = `/admin/portale/${slug}/domeny`;
  return (
    <PortalFrame me={me} slug={slug} tab="domeny">
      {async () => {
        const res = await safely(async () => ({ d: await loadDomains(slug, f), cities: await loadDomainCities(slug) }));
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_0007_HINT}</p>;
        const { d, cities } = res.value;
        const pages = pageCount(d.total);
        const href = (p: number) => listHref(base, { stan: f.state, miasto: f.city, q: f.q, strona: p });
        return (
          <>
            <Notice error={one(sp.error)} ok={one(sp.ok)} />
            <ReadOnlyNote>Wszystkie znalezione strony robota, także jeszcze niesprawdzone, z klasyfikacją i powodami decyzji. Strony, które czekają na decyzję, zatwierdzisz albo odrzucisz w kolumnie „Weryfikacja”.</ReadOnlyNote>
            <div className="chips" style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "0 0 14px" }}>
              <Link className={f.state ? "btn ghost sm" : "btn sm"} href={listHref(base, { miasto: f.city, q: f.q })}>wszystkie ({formatInt(d.states.all ?? 0)})</Link>
              {Object.entries(DOMAIN_STATES).map(([k, v]) => (
                <Link key={k} className={f.state === k ? "btn sm" : "btn ghost sm"} href={listHref(base, { stan: k, miasto: f.city, q: f.q })}>{v.label} ({formatInt(d.states[k] ?? 0)})</Link>
              ))}
            </div>
            <form method="get" action={base} className="filters">
              <input type="hidden" name="stan" value={f.state} />
              <label>Miasto z wyszukiwania
                <select name="miasto" defaultValue={f.city}>
                  <option value="">wszystkie</option>
                  {cities.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.n})</option>)}
                </select>
              </label>
              <label>Domena lub firma zawiera
                <input name="q" defaultValue={f.q} maxLength={80} />
              </label>
              <button type="submit">Filtruj</button>
              {f.state || f.city || f.q ? <Link href={base} className="btn ghost">Wyczyść</Link> : null}
            </form>
            <Card flush title={`Domeny (${formatInt(d.total)})`} sub={`Strona ${f.page + 1} z ${pages} (po ${PORTAL_PAGE_SIZE}). Najnowsze na górze.`}>
              <DataTable
                columns={[
                  { header: "Domena", cell: (r: (typeof d.rows)[number]) => <>{r.canonicalUrl ? <a href={r.canonicalUrl} target="_blank" rel="noopener noreferrer nofollow">{r.host}</a> : r.host}{r.foundQuery ? <div className="muted small">znaleziona: {r.foundQuery}</div> : null}</> },
                  { header: "Miasto", cell: (r) => r.cityHint ?? "-" },
                  { header: "Klasyfikacja", cell: (r) => classificationLabel(r.classification) },
                  { header: "Weryfikacja", cell: (r) => (
                    <>
                      <DomainStatus status={r.verificationStatus} />
                      {r.verificationStatus === "needs_review" || r.verificationStatus === "probable" ? (
                        <form action={setDomainDecisionAction} className="decide">
                          <input type="hidden" name="slug" value={slug} />
                          <input type="hidden" name="item" value={r.domainId} />
                          <input type="hidden" name="back" value={href(f.page)} />
                          <button className="btn sm" name="decision" value="approve">Zatwierdź</button>
                          <button className="btn ghost sm danger" name="decision" value="reject">Odrzuć</button>
                        </form>
                      ) : null}
                    </>
                  ) },
                  { header: "Wynik", num: true, cell: (r) => r.verificationScore ?? "-" },
                  { header: "Powody", cell: (r) => <ul className="plain small">{r.reasons.slice(0, 4).map((x, i) => <li key={i}>{x}</li>)}</ul> },
                  { header: "Firma", cell: (r) => (r.listingId ? <><Link href={`/admin/portale/${slug}/firmy/${r.listingId}`}>{r.firmName}</Link> <FirmStatus status={r.listingStatus} /></> : r.firmName ?? "-") },
                  { header: "Znaleziona", cell: (r) => formatDate(r.firstSeenAt) },
                  { header: "Sprawdzona", cell: (r) => formatDate(r.lastCheckedAt) },
                ]}
                rows={d.rows}
                rowKey={(r) => r.domainId}
                empty="Brak domen dla tych filtrów."
              />
            </Card>
            <Pager page={f.page} pages={pages} href={href} />
          </>
        );
      }}
    </PortalFrame>
  );
}
