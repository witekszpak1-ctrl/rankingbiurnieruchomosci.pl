import Link from "next/link";
import { notFound } from "next/navigation";

import { PortalFrame } from "@/components/portal/PortalFrame";
import { ReadOnlyNote } from "@/components/portal/parts";
import { LineChart } from "@/components/ui/LineChart";
import { BarList, Card, EmptyState, Pill, StatTile } from "@/components/ui/ui";
import { requireAdmin } from "@/lib/auth";
import { formatInt, shortDate } from "@/lib/chart";
import { summarizeTraffic, topBots, trafficSeries } from "@/lib/master";
import { loadReferrers, loadTraffic, MIGRATION_HINT, safely } from "@/lib/master-repo";
import { TRAFFIC_PORTAL } from "@/lib/portal-detail";

export const metadata = { title: "Ruch portalu" };
export const dynamic = "force-dynamic";

export default async function PortalTraffic({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await requireAdmin(`/admin/portale/${slug}/ruch`);
  // Tabela odwiedzin nie ma kolumny z portalem: ruch dotyczy wyłącznie portalu nieruchomości.
  if (slug !== TRAFFIC_PORTAL) notFound();
  return (
    <PortalFrame me={me} slug={slug} tab="ruch">
      {async () => {
        const now = new Date();
        const res = await safely(async () => ({ traffic: await loadTraffic(30), referrers: await loadReferrers(10) }));
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_HINT}</p>;
        const { traffic, referrers } = res.value;
        const sum = summarizeTraffic(traffic, now);
        const series = trafficSeries(traffic, now, 30);
        const humanTotal = series.reduce((s, p) => s + p.human, 0);
        const bots = topBots(traffic, now, 7, 8);
        const maxBot = Math.max(...bots.map((b) => b.views), 1);
        const maxRef = Math.max(...referrers.map((r) => r.views), 1);
        return (
          <>
            <ReadOnlyNote>Ruch liczy nasz serwer przy każdym wejściu, bez adresów IP i danych osobowych. Tabela odwiedzin nie rozróżnia portali, dlatego ta zakładka jest tylko przy portalu nieruchomości. Pełny widok: <Link href="/admin/ruch">Ruch i boty</Link>.</ReadOnlyNote>
            <div className="g4">
              <StatTile icon="eye" tone="good" label="Wejścia ludzi (30 dni)" value={formatInt(sum.humanViews30)} />
              <StatTile icon="bolt" label="Wejścia botów (30 dni)" value={formatInt(sum.botViews30)} />
              <StatTile icon="users" tone="accent" label="Unikalni odwiedzający" value={formatInt(sum.humanVisitors30)} note="suma dziennych unikalnych, ludzie" />
              <StatTile icon="sparkle" tone="warn" label="Boty AI (7 dni)" value={formatInt(sum.aiBots7.total)} />
            </div>
            <Card className="mt-16" title="Wejścia ludzi na dzień" sub={`Ostatnie 30 dni, razem ${formatInt(humanTotal)}`}>
              {humanTotal > 0 ? (
                <LineChart ariaLabel="Wejścia ludzi na dzień w ostatnich 30 dniach" format="int" yLabel="Wejścia ludzi" points={series.map((p) => ({ date: p.day, value: p.human, title: `${shortDate(p.day)}: ${p.human}` }))} />
              ) : (
                <EmptyState icon="eye" title="Brak wejść ludzi w ostatnich 30 dniach" />
              )}
            </Card>
            <div className="g2 mt-16">
              <Card title="Najczęstsze boty (7 dni)" sub="Boty AI oznaczone">
                <BarList ranked empty="Brak wejść botów." items={bots.map((b) => ({ key: b.bot, label: b.bot, valueText: formatInt(b.views), ratio: b.views / maxBot, badge: b.ai ? <Pill tone="brand">AI: {b.ai}</Pill> : undefined, highlight: Boolean(b.ai) }))} />
              </Card>
              <Card title="Najczęstsze źródła wejść (30 dni)" sub="Tylko ludzie">
                <BarList ranked empty="Brak wejść z zewnętrznych źródeł." items={referrers.map((r) => ({ key: r.host, label: r.host, valueText: formatInt(r.views), ratio: r.views / maxRef }))} />
              </Card>
            </div>
          </>
        );
      }}
    </PortalFrame>
  );
}
