import { AppShell } from "@/components/shell/AppShell";
import { Card, DataTable, PageHeader } from "@/components/ui/ui";
import { ProviderCards } from "@/components/widocznosc/ProviderCards";
import { VisibilityTabs } from "@/components/widocznosc/Tabs";
import { requireAdmin } from "@/lib/auth";
import { formatInt, shortDate } from "@/lib/chart";
import { formatUsd } from "@/lib/master";
import { safely } from "@/lib/master-repo";
import { loadDailyUsage, loadEngineUsage, loadLiteScrapeDaily, type EngineUsage } from "@/lib/ranking-repo";
import { ENGINE_SHORT } from "@/lib/ranking-view";
import { PROVIDER_LABEL, dayLines, type DayLine } from "@/lib/usage";

export const metadata = { title: "Zużycie i koszty AI" };
export const dynamic = "force-dynamic";

const num = (n: number | null) => (n ? formatInt(n) : <span className="muted">-</span>);
const usd = (n: number) => (n ? formatUsd(n) : <span className="muted">-</span>);

export default async function AdminAiUsage() {
  const me = await requireAdmin("/admin/widocznosc/zuzycie");
  const [daily, engines, liteAll] = await Promise.all([loadDailyUsage(30), loadEngineUsage(30), safely(() => loadLiteScrapeDaily(30))]);
  const lines = dayLines(daily, liteAll.ok ? liteAll.value : []);
  const totalUsd = engines.reduce((s, e) => s + e.usd, 0);
  const totalCalls = engines.reduce((s, e) => s + e.calls, 0);

  return (
    <AppShell user={me} current="/admin/widocznosc">
      <PageHeader eyebrow="Widoczność w AI" title="Zużycie i koszty" sub={`Ostatnie 30 dni: ${formatInt(totalCalls)} pytań w pomiarze AI, ok. ${formatUsd(totalUsd)}. Dane z bazy, ta strona nie wysyła płatnych zapytań.`} />
      <VisibilityTabs current="/admin/widocznosc/zuzycie" />
      <ProviderCards />

      <Card flush className="mt-16" title="Dzień po dniu" sub="Daty w czasie tajskim. Koszt Claude i LiteScrape to szacunek.">
        <DataTable
          columns={[
            { header: "Dzień", cell: (d: DayLine) => <b>{shortDate(d.day)}</b> },
            { header: "ChatGPT (DataForSEO)", num: true, cell: (d) => num(d.chatgpt.calls) },
            { header: "koszt", num: true, cell: (d) => usd(d.chatgpt.usd) },
            { header: "Claude", num: true, cell: (d) => num(d.claude.calls) },
            { header: "koszt", num: true, cell: (d) => usd(d.claude.usd) },
            { header: "LiteScrape w pomiarze AI", num: true, cell: (d) => num(d.liteAi) },
            { header: "LiteScrape cały robot", num: true, cell: (d) => num(d.liteAll) },
            { header: "Błędy", num: true, cell: (d) => num(d.failed) },
          ]}
          rows={lines}
          rowKey={(d) => d.day}
          empty="Brak zapytań w ostatnich 30 dniach."
        />
      </Card>

      <Card flush className="mt-16" title="Według silnika, 30 dni">
        <DataTable
          columns={[
            { header: "Silnik", cell: (e: EngineUsage) => <b>{ENGINE_SHORT[e.platform] ?? e.platform}</b> },
            { header: "Przez", cell: (e) => PROVIDER_LABEL[e.provider] ?? e.provider },
            { header: "Zapytania", num: true, cell: (e) => formatInt(e.calls) },
            { header: "Udane", num: true, cell: (e) => formatInt(e.done) },
            { header: "Błędy", num: true, cell: (e) => num(e.failed) },
            { header: "Koszt", num: true, cell: (e) => usd(e.usd) },
          ]}
          rows={engines}
          rowKey={(e) => `${e.platform}:${e.provider}`}
          empty="Brak zapytań w ostatnich 30 dniach."
        />
      </Card>
    </AppShell>
  );
}
