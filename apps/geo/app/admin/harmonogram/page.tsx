import Link from "next/link";

import { type SP } from "@/components/Notice";
import { AppShell } from "@/components/shell/AppShell";
import { PortalTag } from "@/components/ui/PortalTag";
import { Card, DataTable, PageHeader, Pill } from "@/components/ui/ui";
import { bucketLabel, parseActivityFilters, SKIP_CATEGORIES, skipCategory } from "@/lib/activity";
import { loadActivity, loadPortalMatrix, loadSkipped, MIGRATION_0011_HINT, type ActivityRow, type PortalMatrixRow, type SkippedRow } from "@/lib/activity-repo";
import { requireAdmin } from "@/lib/auth";
import { loadAutomatData } from "@/lib/automat-repo";
import { buildScheduleRows, type AutomatInput, type ScheduleRow } from "@/lib/automat-status";
import { formatInt } from "@/lib/chart";
import { loadLiteScrapeBalance, safely } from "@/lib/master-repo";
import { formatWhen, PORTALS_LABEL, RUNS_ON_LABEL, SCHEDULE } from "@/lib/schedule";

export const metadata = { title: "Harmonogram" };
export const dynamic = "force-dynamic";

const REAL_ESTATE = "nieruchomosci";
const TONE = { serwer: "good", claude: "brand", wylaczone: "neutral" } as const;

type Row = ScheduleRow & { item: (typeof SCHEDULE)[number] };

const latest = (dates: (Date | null | undefined)[]): Date | null =>
  dates.reduce<Date | null>((m, d) => (d && (m === null || d > m) ? d : m), null);

/** Wiersze "kto co robi": terminy z harmonogramu, a "ostatnio" z bazy. */
async function mechanisms(now: Date, portals: PortalMatrixRow[]): Promise<Row[]> {
  const [data, balance] = await Promise.all([loadAutomatData(null), safely(loadLiteScrapeBalance)]);
  const input: AutomatInput = { now, scope: null, running: data.running, lastPerStage: data.lastPerStage, recent: data.recent, failed24h: data.failed24h, queue: data.queue, domainsToProbe: data.domainsToProbe, domainsToVerify: data.domainsToVerify, lastMeasuredAt: data.lastMeasuredAt, verticalNames: data.verticalNames };
  // Szukanie nieruchomości i nowych branż ma te same etapy, więc "ostatnio" bierzemy z portali, których dotyczy.
  const override: Record<string, Date | null> = {
    pipeline: latest(portals.filter((p) => p.slug === REAL_ESTATE).map((p) => p.lastSearch)),
    collect: latest(portals.filter((p) => p.slug !== REAL_ESTATE).map((p) => p.lastSearch)),
    sessions: latest(portals.map((p) => p.lastDescribed)),
    saldo: balance.ok ? (balance.value.samples[0]?.checkedAt ?? null) : null,
  };
  return buildScheduleRows(input, SCHEDULE).map((r, i) => {
    const item = SCHEDULE[i];
    const last = item.key in override ? override[item.key] : r.last;
    return { ...r, item, last, lastText: last ? formatWhen(last, now) : "brak" };
  });
}

function activityColumns(all: boolean) {
  const num = (header: string, pick: (r: ActivityRow) => number, tone = "") => ({ header, num: true, cell: (r: ActivityRow) => (pick(r) ? <span className={`n ${tone}`}>{formatInt(pick(r))}</span> : <span className="zero">0</span>) });
  return [
    { header: "Kiedy", cell: (r: ActivityRow) => <strong>{bucketLabel(r.bucket)}</strong> },
    ...(all ? [num("Tury Claude", (r) => r.turns, "v"), num("Napisane przez Claude", (r) => r.written, "v")] : []),
    num("Opisy zapisane w bazie", (r) => r.descriptions, "g"),
    num("Opublikowane firmy", (r) => r.published, "b"),
    num("Nowe strony firm", (r) => r.newDomains, "t"),
    num("Zapytania LiteScrape", (r) => r.calls, "w"),
    num("Przebiegi robota", (r) => r.runs),
    { header: "Błędy", num: true, cell: (r: ActivityRow) => (r.failed ? <Pill tone="bad">{r.failed}</Pill> : <span className="muted">0</span>) },
  ];
}

export default async function AdminHarmonogram({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/harmonogram");
  const f = parseActivityFilters(await searchParams);
  const now = new Date();
  const res = await safely(async () => {
    const portals = await loadPortalMatrix();
    const [rows, activity, skipped] = await Promise.all([mechanisms(now, portals), loadActivity(f.unit, f.portal || null), loadSkipped(f.portal || null)]);
    return { portals, rows, activity, skipped };
  });
  const d = res.ok ? res.value : null;
  const csv = `/admin/harmonogram/export?widok=${f.unit === "day" ? "dni" : "godziny"}${f.portal ? `&portal=${f.portal}` : ""}`;

  const total: PortalMatrixRow = { slug: "", name: "Razem", published: 0, pending: 0, lastSearch: null, lastDescribed: null, newDomains24h: 0, descriptions24h: 0, published24h: 0, calls24h: 0 };
  for (const p of d?.portals ?? []) {
    total.published += p.published; total.pending += p.pending; total.newDomains24h += p.newDomains24h;
    total.descriptions24h += p.descriptions24h; total.published24h += p.published24h; total.calls24h += p.calls24h;
  }
  total.lastSearch = latest((d?.portals ?? []).map((p) => p.lastSearch));
  total.lastDescribed = latest((d?.portals ?? []).map((p) => p.lastDescribed));

  const names = Object.fromEntries((d?.portals ?? []).map((p) => [p.slug, p.name]));
  const dayAgo = now.getTime() - 24 * 3_600_000;
  const reasons = SKIP_CATEGORIES.map((category) => {
    const rows = (d?.skipped ?? []).filter((s) => skipCategory(s.code, s.reason) === category);
    return { category, day: rows.filter((s) => s.at.getTime() > dayAgo).length, month: rows.length };
  }).filter((r) => r.month > 0).sort((a, b) => b.month - a.month);

  return (
    <AppShell user={me} current="/admin/harmonogram">
      <PageHeader eyebrow="Dane" title="Harmonogram" sub="Co się uruchamia, kiedy, który mechanizm za to odpowiada i na których portalach. Niżej historia do analizy. Godziny w czasie tajskim." />
      {!d ? <p className="error" role="alert">{MIGRATION_0011_HINT}</p> : null}

      {d ? (
        <>
          <Card flush title="Kto co robi" sub="Każdy mechanizm z terminem i ostatnim uruchomieniem">
            <DataTable
              columns={[
                { header: "Mechanizm", cell: (r: Row) => (<><strong>{r.label}</strong><span className="cell-sub">{r.what}</span></>) },
                { header: "Kto to robi", cell: (r) => <Pill tone={TONE[r.item.runsOn]} dot>{RUNS_ON_LABEL[r.item.runsOn]}</Pill> },
                { header: "Portale", cell: (r) => PORTALS_LABEL[r.item.portals] },
                { header: "Jak często", cell: (r) => (<>{r.when}{r.limit ? <span className="cell-sub">{r.limit}</span> : null}</>) },
                { header: "Ostatnio", cell: (r) => r.lastText },
                { header: "Następny raz", cell: (r) => (r.item.runsOn === "wylaczone" ? "nie rusza" : r.nextText) },
              ]}
              rows={d.rows}
              rowKey={(r) => r.key}
            />
          </Card>

          <Card flush className="mt-16" title="Portale" sub="Co robi się na każdej stronie i ile przybyło w ostatniej dobie">
            <DataTable
              columns={[
                { header: "Portal", cell: (p: PortalMatrixRow) => (p.slug ? <Link href={`/admin/portale/${p.slug}`}><PortalTag slug={p.slug} name={p.name} /></Link> : <strong>{p.name}</strong>) },
                { header: "Szukanie firm", cell: (p) => (<>{p.slug === REAL_ESTATE ? "serwer, co godzinę o :17" : p.slug ? "serwer, co 6 godzin" : "serwer"}<span className="cell-sub">ostatnio: {formatWhen(p.lastSearch, now)}</span></>) },
                { header: "Pisanie opisów", cell: (p) => (<>{p.slug ? "Claude, co pół godziny" : "Claude"}<span className="cell-sub">ostatni zapis: {formatWhen(p.lastDescribed, now)}</span></>) },
                { header: "Czeka na opis", num: true, cell: (p) => formatInt(p.pending) },
                { header: "Na stronie", num: true, cell: (p) => formatInt(p.published) },
                { header: "Doba: nowe strony", num: true, cell: (p) => formatInt(p.newDomains24h) },
                { header: "Doba: opisy", num: true, cell: (p) => formatInt(p.descriptions24h) },
                { header: "Doba: opublikowane", num: true, cell: (p) => formatInt(p.published24h) },
                { header: "Doba: LiteScrape", num: true, cell: (p) => formatInt(p.calls24h) },
              ]}
              rows={[...d.portals, total]}
              rowKey={(p) => p.slug || "razem"}
              rowClass={(p) => (p.slug ? undefined : "row-total")}
              empty="Brak katalogów."
            />
          </Card>

          <h2 className="sec" id="historia">Historia do analizy</h2>
          <form method="get" action="/admin/harmonogram" className="filters">
            <label>Portal
              <select name="portal" defaultValue={f.portal}>
                <option value="">wszystkie</option>
                {d.portals.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
              </select>
            </label>
            <label>Widok
              <select name="widok" defaultValue={f.unit === "day" ? "dni" : "godziny"}>
                <option value="godziny">godzina po godzinie (48 godzin)</option>
                <option value="dni">dzień po dniu (30 dni)</option>
              </select>
            </label>
            <button type="submit">Pokaż</button>
            <a href={csv} className="btn ghost">Pobierz CSV (z podziałem na portale)</a>
          </form>
          <Card flush title={f.unit === "day" ? "Dzień po dniu" : "Godzina po godzinie"} sub="Najnowsze na górze">
            <DataTable columns={activityColumns(!f.portal)} rows={d.activity} rowKey={(r) => r.bucket} empty="W tym czasie nic się nie działo." />
          </Card>
          <h2 className="sec">Pominięte i dlaczego</h2>
          <Card flush title="Powody razem" sub={f.portal ? `Portal: ${names[f.portal] ?? f.portal}` : "Wszystkie portale"}>
            <DataTable
              columns={[
                { header: "Powód", cell: (r: (typeof reasons)[number]) => <strong>{r.category}</strong> },
                { header: "Ostatnia doba", num: true, cell: (r) => formatInt(r.day) },
                { header: "30 dni", num: true, cell: (r) => formatInt(r.month) },
              ]}
              rows={reasons}
              rowKey={(r) => r.category}
              empty="Nic nie zostało pominięte."
            />
          </Card>
          <Card flush className="mt-16" title="Ostatnie 100 pominiętych firm" sub="Powód zapisany przez Claude">
            <DataTable
              columns={[
                { header: "Kiedy", cell: (s: SkippedRow) => formatWhen(s.at, now) },
                { header: "Portal", cell: (s) => <PortalTag slug={s.slug} name={names[s.slug]} /> },
                { header: "Firma", cell: (s) => (<><strong>{s.firm}</strong>{s.host ? <span className="cell-sub">{s.host}</span> : null}</>) },
                { header: "Dlaczego", cell: (s) => <span className="small">{s.reason || "brak opisu powodu"}</span> },
              ]}
              rows={d.skipped.slice(0, 100)}
              rowKey={(s, i) => `${s.at.getTime()}-${i}`}
              empty="Nic nie zostało pominięte."
            />
          </Card>
          <p><a href={`/admin/harmonogram/export?dane=pominiete${f.portal ? `&portal=${f.portal}` : ""}`} className="btn ghost">Pobierz pominięte (CSV, 30 dni)</a></p>

          <p className="note">
            "Opisy zapisane w bazie" to chwila, w której serwer wczytał gotowy opis (co godzinę o :47), więc jest później niż samo pisanie.
            "Tury Claude" i "Napisane przez Claude" pochodzą z raportów, które Claude zapisuje po każdej turze, i dotyczą wszystkich portali razem.
          </p>
        </>
      ) : null}
    </AppShell>
  );
}
