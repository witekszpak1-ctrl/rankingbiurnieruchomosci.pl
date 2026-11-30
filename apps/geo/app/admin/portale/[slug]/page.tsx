import Link from "next/link";

import { AutomatCard } from "@/components/automat/AutomatCard";
import { StageName } from "@/components/automat/StageName";
import { PortalFrame } from "@/components/portal/PortalFrame";
import { ReadOnlyNote } from "@/components/portal/parts";
import { LineChart } from "@/components/ui/LineChart";
import { BarList, Card, DataTable, Donut, EmptyState, StatTile } from "@/components/ui/ui";
import { fillDays, formatDate, formatDateTime, formatShare } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt, shortDate } from "@/lib/chart";
import { formatDuration, RUN_STATUS_LABEL, runTone } from "@/lib/master";
import { DOMAIN_STATUS_LABEL, loadPortalDetail, safely } from "@/lib/master-repo";
import { CLASSIFICATION_LABEL, FIRM_STATUS_LABEL, LISTING_STATUS_ORDER, listHref } from "@/lib/portal-detail";
import { loadPortalCounts, loadPortalLastRuns, loadSubmissionCounts, MIGRATION_0007_HINT } from "@/lib/portal-detail-repo";
import { Pill } from "@/components/ui/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `Portal ${slug}` };
}

export default async function AdminPortalDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await requireAdmin(`/admin/portale/${slug}`);
  return (
    <PortalFrame me={me} slug={slug} tab="przeglad">
      {(portal) => <Overview slug={slug} portal={portal} />}
    </PortalFrame>
  );
}

async function Overview({ slug, portal }: { slug: string; portal: { published: number; publishedFirms: number; brands: number; publishedCities: number; lastPublishedAt: Date | null; domainsTotal: number; lastDomainAt: Date | null; hasStats: boolean } }) {
  const dres = await safely(() => loadPortalDetail(slug));
  const d = dres.ok ? dres.value : null;
  const dtl = await safely(async () => ({
    counts: await loadPortalCounts(slug),
    runs: await loadPortalLastRuns(slug),
    leads: await loadSubmissionCounts("leads", slug),
    claims: await loadSubmissionCounts("claims", slug),
    requests: await loadSubmissionCounts("requests", slug),
  }));
  const x = dtl.ok ? dtl.value : null;
  const series = d ? fillDays(d.domainsDaily.map((y) => ({ day: y.day, count: y.count })), new Date().toISOString().slice(0, 10), 30) : [];
  const seriesTotal = series.reduce((sum, p) => sum + p.count, 0);
  const maxCity = Math.max(...(d?.cities.map((c) => c.published) ?? [1]), 1);
  const statusTotal = d?.statusCounts.reduce((sum, y) => sum + y.count, 0) ?? 0;
  const newCount = (rows: { status: string; n: number }[]) => rows.filter((r) => r.status === "new").reduce((sum, r) => sum + r.n, 0);
  const totalCount = (rows: { n: number }[]) => rows.reduce((sum, r) => sum + r.n, 0);
  const base = `/admin/portale/${slug}`;
  return (
    <>
      <ReadOnlyNote />
      {!d ? <p className="error" role="alert">Nie udało się wczytać danych portalu (widoki z migracji 0005).</p> : null}
      {!x ? <p className="muted small">{MIGRATION_0007_HINT}</p> : null}

      <AutomatCard scope={slug} />

      {d ? (
        <>
          {!portal.hasStats ? (
            <p className="muted small">Ten portal nie ma jeszcze branży w katalogu (brak wiersza w tabeli branż), więc nie ma statystyk danych.</p>
          ) : null}
          <div className="g4">
            <StatTile icon="check" tone="good" label="Firmy na stronie" value={formatInt(portal.publishedFirms)} note={`wpisów w miastach: ${formatInt(portal.published)} (firma w kilku miastach ma kilka)`} />
            <StatTile icon="globe" label="Miasta z profilami" value={formatInt(portal.publishedCities)} note={`ostatnia publikacja: ${formatDate(portal.lastPublishedAt)}`} />
            <StatTile icon="database" tone="accent" label="Domeny znalezione" value={formatInt(portal.domainsTotal)} note={`ostatnia nowa: ${formatDate(portal.lastDomainAt)}`} />
            <StatTile icon="pulse" tone="warn" label="Odpowiedzi AI (branża)" value={formatInt(d.ai.answers)} note={`ostatni pomiar: ${formatDateTime(d.ai.lastMeasuredAt)}`} />
          </div>

          {x?.counts ? (
            <>
              <h2 className="sec">Wpisy firm według statusu</h2>
              <div className="g4">
                {LISTING_STATUS_ORDER.map((st) => (
                  <StatTile key={st} label={FIRM_STATUS_LABEL[st]} value={formatInt(x.counts!.listings[st] ?? 0)} href={listHref(`${base}/firmy`, { status: st })} />
                ))}
                <StatTile label="Domeny do sprawdzenia strony" value={formatInt(x.counts.queueProbe)} note="klasa nieznana, status kandydat" href={listHref(`${base}/domeny`, { stan: "czeka" })} />
                <StatTile label="Domeny do weryfikacji" value={formatInt(x.counts.queueVerify)} note="strona firmy lub niepewna, status kandydat" href={listHref(`${base}/domeny`, { stan: "biuro" })} />
                <StatTile label="Kolejka przeglądu" value={formatInt((x.counts.domains.needs_review ?? 0) + (x.counts.domains.probable ?? 0))} note="do przeglądu i prawdopodobne" href={listHref(`${base}/domeny`, { stan: "do_weryfikacji" })} />
                <StatTile label="Domeny odrzucone" value={formatInt(x.counts.domains.rejected ?? 0)} href={listHref(`${base}/domeny`, { stan: "odrzucona" })} />
              </div>
            </>
          ) : null}

          {x ? (
            <>
              <h2 className="sec">Zgłoszenia i zapytania</h2>
              <div className="g4">
                <StatTile label="Zapytania klientów" value={formatInt(totalCount(x.leads))} note={`nowych: ${formatInt(newCount(x.leads))}`} href={listHref(`${base}/zgloszenia`, { typ: "zapytania" })} />
                <StatTile label="Zgłoszenia właścicieli" value={formatInt(totalCount(x.claims))} note={`nowych: ${formatInt(newCount(x.claims))}`} href={listHref(`${base}/zgloszenia`, { typ: "wlasciciele" })} />
                <StatTile label="Wiadomości od firm" value={formatInt(totalCount(x.requests))} note={`nowych: ${formatInt(newCount(x.requests))}`} href={listHref(`${base}/zgloszenia`, { typ: "wiadomosci" })} />
                <StatTile label="Ruch na stronie" value="Ruch" note="ludzie i boty, 30 dni" href={`${base}/ruch`} />
              </div>
            </>
          ) : null}

          <div className="g2 mt-16">
            <Card title="Opublikowane profile według miast" sub="15 miast z największą liczbą">
              <BarList
                ranked
                empty="Brak opublikowanych profili."
                items={d.cities.map((c) => ({ key: c.city, label: c.city, valueText: c.published, ratio: c.published / maxCity }))}
              />
              <p className="note"><Link href={`${base}/miasta`}>Wszystkie miasta</Link></p>
            </Card>
            <Card title="Domeny według statusu weryfikacji" sub={`Razem ${formatInt(statusTotal)}`}>
              {statusTotal > 0 ? (
                <Donut
                  centerValue={formatInt(statusTotal)}
                  centerLabel="domen"
                  segments={d.statusCounts.filter((y) => y.count > 0).map((y) => ({ label: DOMAIN_STATUS_LABEL[y.status] ?? y.status, value: y.count }))}
                />
              ) : (
                <EmptyState icon="database" title="Brak domen">Robot nie zebrał jeszcze domen dla tej branży.</EmptyState>
              )}
              {x?.counts ? (
                <p className="note">
                  Według klasyfikacji: {Object.entries(x.counts.classification).filter(([, n]) => n > 0).map(([k, n]) => `${CLASSIFICATION_LABEL[k] ?? k} ${formatInt(n)}`).join(", ") || "brak"}.
                </p>
              ) : null}
            </Card>
          </div>

          {x ? (
            <Card flush className="mt-16" title="Ostatni przebieg każdego etapu robota" sub="Z 30 dni, tylko ta branża">
              <DataTable
                columns={[
                  { header: "Etap", cell: (r: (typeof x.runs)[number]) => <StageName stage={r.stage} /> },
                  { header: "Status", cell: (r) => <Pill tone={runTone(r.status)} dot>{RUN_STATUS_LABEL[r.status] ?? r.status}</Pill> },
                  { header: "Start", cell: (r) => formatDateTime(r.startedAt) },
                  { header: "Czas", cell: (r) => formatDuration(r.startedAt, r.finishedAt) },
                ]}
                rows={x.runs}
                rowKey={(r) => r.stage}
                empty="Brak przebiegów tej branży w ostatnich 30 dniach."
              />
              <p className="note" style={{ padding: "0 16px 12px" }}><Link href={`${base}/przebiegi`}>Wszystkie przebiegi</Link></p>
            </Card>
          ) : null}

          <Card className="mt-16" title="Nowe domeny dziennie" sub={`Ostatnie 30 dni, razem ${formatInt(seriesTotal)}`}>
            {seriesTotal > 0 ? (
              <LineChart
                ariaLabel="Liczba nowych domen na dzień w ostatnich 30 dniach"
                format="int"
                yLabel="Nowe domeny na dzień"
                points={series.map((p) => ({ date: p.day, value: p.count, title: `${shortDate(p.day)}: ${p.count}` }))}
              />
            ) : (
              <EmptyState icon="pulse" title="Brak nowych domen w ostatnich 30 dniach" />
            )}
          </Card>

          <h2 className="sec">Pomiary AI dla branży</h2>
          <div className="g2">
            <Card flush title="Najczęściej wymieniane firmy" sub={`Z gotowych odpowiedzi dla branży (${d.ai.answers})`}>
              <DataTable
                columns={[
                  { header: "Firma", cell: (f: (typeof d.ai.topFirms)[number]) => <>{f.name} {f.inCatalog ? <span className="pill own">w katalogu</span> : null}</> },
                  { header: "Odpowiedzi", num: true, cell: (f) => f.answers },
                  { header: "Udział", cell: (f) => formatShare(f.answers, d.ai.answers) },
                  { header: "Polecona", num: true, cell: (f) => f.recommended },
                ]}
                rows={d.ai.topFirms}
                rowKey={(f) => f.name}
                empty="Brak pomiarów dla tej branży (pytania z industry = slug)."
              />
            </Card>
            <Card title="Cytowania naszego portalu" sub="Odpowiedzi ze źródłami">
              <div className="t-val">{formatShare(d.ai.ownCitations, d.ai.answersWithCitations)}</div>
              <p className="note">Odpowiedzi cytujące nasz portal wśród odpowiedzi ze źródłami: {d.ai.answersWithCitations}. Nieudane pomiary: {d.ai.failed}.</p>
              <p className="note"><Link href="/admin/pomiary">Wszystkie pomiary</Link></p>
            </Card>
          </div>
        </>
      ) : null}
    </>
  );
}
