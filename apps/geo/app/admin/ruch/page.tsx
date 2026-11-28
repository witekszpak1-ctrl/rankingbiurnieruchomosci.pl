import { AppShell } from "@/components/shell/AppShell";
import { LineChart } from "@/components/ui/LineChart";
import { BarList, Card, DataTable, EmptyState, PageHeader, Pill, Segmented, StatTile } from "@/components/ui/ui";
import { requireAdmin } from "@/lib/auth";
import { formatInt, shortDate } from "@/lib/chart";
import { aiBotsPages, groupBotPages, summarizeTraffic, topBots, trafficSeries, type PagesRow } from "@/lib/master";
import { listPortalNav, loadBotPages, loadHumanPages, loadReferrers, loadTraffic, MIGRATION_0006_HINT, MIGRATION_HINT, safely } from "@/lib/master-repo";
import { parsePortalFilter } from "@/lib/traffic-sql";

export const metadata = { title: "Ruch i boty" };
export const dynamic = "force-dynamic";

export default async function AdminTraffic({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireAdmin("/admin/ruch");
  const sp = await searchParams;
  const portals = await safely(listPortalNav);
  const nav = portals.ok ? portals.value : [];
  const portal = parsePortalFilter(sp, nav.map((p) => p.slug));
  const portalName = nav.find((p) => p.slug === portal)?.name ?? null;
  const filterItems = [
    { label: "Wszystkie", href: "/admin/ruch", active: portal === null },
    ...nav.map((p) => ({ label: p.name, href: `/admin/ruch?portal=${p.slug}`, active: portal === p.slug })),
  ];
  const now = new Date();
  const res = await safely(async () => ({ traffic: await loadTraffic(30, portal), referrers: await loadReferrers(15, portal) }));
  const pagesRes = await safely(async () => ({ bots: await loadBotPages(portal), humans: await loadHumanPages(15, portal) }));
  const botGroups = pagesRes.ok ? groupBotPages(pagesRes.value.bots) : [];
  const aiPages = pagesRes.ok ? aiBotsPages(pagesRes.value.bots, 15) : [];
  const d = res.ok ? res.value : null;
  const sum = d ? summarizeTraffic(d.traffic, now) : null;
  const series = d ? trafficSeries(d.traffic, now, 30) : [];
  const bots = d ? topBots(d.traffic, now, 7, 10) : [];
  const maxBot = Math.max(...bots.map((b) => b.views), 1);
  const maxRef = Math.max(...(d?.referrers.map((r) => r.views) ?? [1]), 1);
  const humanTotal = series.reduce((s, p) => s + p.human, 0);
  const botTotal = series.reduce((s, p) => s + p.bot, 0);

  return (
    <AppShell user={me} current="/admin/ruch">
      <PageHeader eyebrow="Ruch" title="Ruch i boty" sub={`Kto wchodzi na ${portalName ? `portal ${portalName}` : "nasze portale (wszystkie razem)"}: ludzie i boty (wyszukiwarki, boty AI), skąd przychodzą i które strony oglądają. Dane liczy nasz serwer przy każdym wejściu (tabela odwiedzin), bez skryptów w przeglądarce, adresów IP i danych osobowych. Wejścia sprzed rozdzielenia portali liczymy jako portal nieruchomości.`} />
      <div className="mt-16"><Segmented label="Portal" items={filterItems} /></div>
      {!d || !sum ? <p className="error" role="alert">{MIGRATION_HINT}</p> : null}

      {d && sum ? (
        <>
          <div className="g4">
            <StatTile icon="eye" tone="good" label="Wejścia ludzi (30 dni)" value={formatInt(sum.humanViews30)} note="pełne wejścia i przejścia w serwisie" hint="Wejścia osób (nie botów) w ostatnich 30 dniach: pełne otwarcia strony i przejścia między stronami serwisu." />
            <StatTile icon="bolt" label="Wejścia botów (30 dni)" value={formatInt(sum.botViews30)} note="wyszukiwarki, boty AI, podglądy linków" hint="Automaty rozpoznane po nazwie przeglądarki: Googlebot, Bingbot, boty AI (OpenAI, Claude, Perplexity) i podglądy linków. To nie są klienci." />
            <StatTile icon="users" tone="accent" label="Unikalni odwiedzający" value={formatInt(sum.humanVisitors30)} note="suma dziennych unikalnych, ludzie" hint="Osoby liczone osobno każdego dnia (skrót zmienia się co dobę), więc ta sama osoba w dwa dni liczy się dwa razy." />
            <StatTile icon="sparkle" tone="warn" label="Boty AI (7 dni)" value={formatInt(sum.aiBots7.total)} note={`OpenAI: ${sum.aiBots7.groups.OpenAI}, Claude: ${sum.aiBots7.groups.Claude}, Perplexity: ${sum.aiBots7.groups.Perplexity}`} hint="Odwiedziny botów firm AI (OAI-SearchBot, ChatGPT-User, GPTBot, Claude, Perplexity) w 7 dni. Im częściej, tym większa szansa, że AI zna nasze strony." />
          </div>

          <div className="g2 mt-16">
            <Card title="Wejścia ludzi na dzień" sub={`Ostatnie 30 dni, razem ${formatInt(humanTotal)}`}>
              {humanTotal > 0 ? (
                <LineChart ariaLabel="Wejścia ludzi na dzień w ostatnich 30 dniach" format="int" yLabel="Wejścia ludzi" points={series.map((p) => ({ date: p.day, value: p.human, title: `${shortDate(p.day)}: ${p.human}` }))} />
              ) : (
                <EmptyState icon="eye" title="Brak wejść ludzi w ostatnich 30 dniach" />
              )}
            </Card>
            <Card title="Wejścia botów na dzień" sub={`Ostatnie 30 dni, razem ${formatInt(botTotal)}`}>
              {botTotal > 0 ? (
                <LineChart ariaLabel="Wejścia botów na dzień w ostatnich 30 dniach" format="int" yLabel="Wejścia botów" points={series.map((p) => ({ date: p.day, value: p.bot, title: `${shortDate(p.day)}: ${p.bot}` }))} />
              ) : (
                <EmptyState icon="bolt" title="Brak wejść botów w ostatnich 30 dniach" />
              )}
            </Card>
          </div>

          <div className="g2 mt-16">
            <Card title="Najczęstsze boty (7 dni)" sub="Boty AI oznaczone">
              <BarList
                ranked
                empty="Brak wejść botów w ostatnich 7 dniach."
                items={bots.map((b) => ({ key: b.bot, label: b.bot, valueText: formatInt(b.views), ratio: b.views / maxBot, badge: b.ai ? <Pill tone="brand">AI: {b.ai}</Pill> : undefined, highlight: Boolean(b.ai) }))}
              />
            </Card>
            <Card title="Najczęstsze źródła wejść (30 dni)" sub="Tylko ludzie, domena odsyłająca bez ścieżki">
              <BarList
                ranked
                empty="Brak wejść z zewnętrznych źródeł."
                items={d.referrers.map((r) => ({ key: r.host, label: r.host, sub: `${formatInt(r.visitors)} odwiedzających`, valueText: formatInt(r.views), ratio: r.views / maxRef }))}
              />
            </Card>
          </div>

          <Card className="mt-16" title="Dokąd chodzą boty AI" sub="Najczęściej odwiedzane strony przez wszystkie boty AI razem (OpenAI, Claude, Perplexity)">
            {pagesRes.ok ? <PagesTable rows={aiPages} empty="Brak wejść botów AI w ostatnich 30 dniach." /> : <p className="error" role="alert">{MIGRATION_0006_HINT}</p>}
          </Card>

          {pagesRes.ok ? (
            <>
              <h2 className="mt-16">Strony wg bota</h2>
              <p className="muted">Dla każdego bota najczęściej odwiedzane strony: wejścia z 7 i z 30 dni.</p>
              <div className="g2 mt-16">
                {botGroups.length === 0 ? <EmptyState icon="bolt" title="Brak wejść botów w ostatnich 30 dniach" /> : null}
                {botGroups.map((g) => (
                  <Card key={g.bot} title={g.bot} sub={`${formatInt(g.views30)} wejść w 30 dni, ${formatInt(g.views7)} w 7 dni`}>
                    {g.ai ? <p><Pill tone="brand">AI: {g.ai}</Pill></p> : null}
                    <PagesTable rows={g.pages} empty="Brak stron." />
                  </Card>
                ))}
              </div>
              <Card className="mt-16" title="Najczęściej oglądane strony przez ludzi" sub="Ścieżki bez parametrów, 30 dni (obok 7 dni)">
                <PagesTable rows={pagesRes.value.humans} empty="Brak wejść ludzi w ostatnich 30 dniach." />
              </Card>
            </>
          ) : null}
        </>
      ) : null}
    </AppShell>
  );
}

function PagesTable({ rows, empty }: { rows: PagesRow[]; empty: string }) {
  return (
    <DataTable
      columns={[
        { header: "Strona", cell: (r: PagesRow) => <code>{r.path || "/"}</code> },
        { header: "7 dni", num: true, cell: (r) => formatInt(r.views7) },
        { header: "30 dni", num: true, cell: (r) => formatInt(r.views30) },
      ]}
      rows={rows}
      rowKey={(r) => r.path}
      empty={empty}
    />
  );
}
