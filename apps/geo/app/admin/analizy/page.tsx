import Link from "next/link";

import { AppShell } from "@/components/shell/AppShell";
import { Card, DataTable, EmptyState, PageHeader, Pill, StatTile } from "@/components/ui/ui";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { industryBySlug } from "@/lib/live/prompts";
import { liveTotals, loadKeys, PER_SITE_PER_DAY, PER_VISITOR_PER_DAY, recentLive, RESULT_DAYS, type LiveRow } from "@/lib/live/repo";

export const metadata = { title: "Analizy na żywo" };
export const dynamic = "force-dynamic";

const STATUS: Record<LiveRow["status"], { label: string; tone: "good" | "warn" | "bad" | "neutral" }> = {
  done: { label: "gotowa", tone: "good" },
  running: { label: "w toku", tone: "neutral" },
  needs_input: { label: "czeka na miasto/branżę", tone: "warn" },
  failed: { label: "nieudana", tone: "bad" },
};

function usd(x: number | null): string {
  return x === null ? "-" : `${x.toFixed(3).replace(".", ",")} USD`;
}

export default async function AdminLive() {
  const me = await requireAdmin("/admin/analizy");
  let rows: LiveRow[] | null = null;
  let totals = { day: 0, week: 0, costWeek: 0 };
  try {
    [rows, totals] = await Promise.all([recentLive(150), liveTotals()]);
  } catch {
    rows = null;
  }
  const keys = await loadKeys();
  return (
    <AppShell user={me} current="/admin/analizy">
      <PageHeader
        eyebrow="Widoczność AI"
        title="Analizy na żywo"
        sub={`Darmowy audyt dowolnej strony bez konta: czytamy stronę główną i zadajemy asystentom AI pytania biblioteki dla miasta firmy. Limity: ${PER_VISITOR_PER_DAY} analizy na dobę z jednego adresu IP i ${PER_SITE_PER_DAY} na dobę na całą stronę. Wynik dla adresu pokazujemy ${RESULT_DAYS} dni bez nowych kosztów.`}
      />
      <div className="g4">
        <StatTile icon="bolt" label="Analizy w ostatniej dobie" value={totals.day} note={`limit ${PER_SITE_PER_DAY}`} />
        <StatTile icon="chart" tone="accent" label="Analizy w 7 dni" value={totals.week} />
        <StatTile icon="wallet" tone="warn" label="Koszt w 7 dni" value={usd(totals.costWeek)} note="suma kosztów odpowiedzi" />
        <StatTile
          icon="settings"
          tone={keys.litescrape ? "good" : "warn"}
          label="Klucze"
          value={[keys.litescrape ? "LiteScrape" : null, keys.dataforseo ? "ChatGPT" : null, keys.anthropic ? "Claude" : null].filter(Boolean).join(", ") || "brak"}
          note={keys.litescrape ? "dodaj brakujące w Ustawieniach" : "bez LiteScrape analiza nie ruszy"}
          href="/admin/ustawienia#klucze"
        />
      </div>
      <Card className="mt-16" flush title="Ostatnie analizy" sub="Najnowsze na górze. Szczegół błędu widzi tylko admin.">
        {rows === null ? (
          <div style={{ padding: 20 }}>
            <EmptyState icon="database" title="Tabela analiz jeszcze nie istnieje">
              Uruchom migrację bazy (plik db/geo/0019_analiza_na_zywo.sql, polecenie npm run migrate rolą właściciela bazy).
            </EmptyState>
          </div>
        ) : (
          <DataTable
            columns={[
              { header: "Kiedy", cell: (r: LiveRow) => <span className="small">{formatDateTime(r.createdAt)}</span> },
              {
                header: "Strona",
                cell: (r: LiveRow) => (
                  <div className="metric-name">
                    <b>
                      <Link href={`/audyt/${encodeURIComponent(r.domain)}`}>{r.domain}</Link>
                    </b>
                    <span>{[r.firmName, r.city, industryBySlug(r.industry)?.name].filter(Boolean).join(" · ") || "-"}</span>
                  </div>
                ),
              },
              {
                header: "Stan",
                cell: (r: LiveRow) => (
                  <>
                    <Pill tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Pill>
                    {r.status === "failed" ? <span className="cell-sub">{r.detected.problem ?? r.error}</span> : null}
                  </>
                ),
              },
              { header: "Odpowiedzi", cell: (r: LiveRow) => <span>{r.callsTotal ? `${r.callsDone - r.callsFailed} z ${r.callsTotal}` : "-"}</span> },
              { header: "Wynik", cell: (r: LiveRow) => <span>{r.result?.score ?? "-"}</span> },
              { header: "Koszt", cell: (r: LiveRow) => <span className="small">{usd(r.costUsd)}</span> },
            ]}
            rows={rows}
            rowKey={(r) => r.id}
            empty="Nikt jeszcze nie zrobił analizy na żywo."
          />
        )}
      </Card>
    </AppShell>
  );
}
