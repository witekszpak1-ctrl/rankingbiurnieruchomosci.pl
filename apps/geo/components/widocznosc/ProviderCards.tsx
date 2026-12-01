import { Card, Pill, StatTile } from "@/components/ui/ui";
import { formatInt } from "@/lib/chart";
import { liteScrapeStatus } from "@/lib/litescrape-status";
import { formatUsd } from "@/lib/master";
import { loadLiteScrapeBalance, safely } from "@/lib/master-repo";
import { loadDailyUsage, loadDataForSeoBalance } from "@/lib/ranking-repo";
import { DATAFORSEO_LOW_USD, providerTotals, runwayDays } from "@/lib/usage";
import { formatWhen } from "@/lib/schedule";

const days = (n: number | null) => (n === null ? "-" : n < 1 ? "mniej niż dzień" : `${Math.floor(n)} dni`);

/** Trzy płatne usługi pomiaru AI obok siebie: saldo, ile zapytań i ile to kosztowało. Tylko odczyt z bazy. */
export async function ProviderCards() {
  const [usageRes, liteRes, dfsRes] = await Promise.all([
    safely(() => loadDailyUsage(30)),
    safely(loadLiteScrapeBalance),
    safely(loadDataForSeoBalance),
  ]);
  if (!usageRes.ok) return <p className="note">Zużycie będzie widoczne po przygotowaniu bazy pomiaru.</p>;
  const now = new Date();
  const since7 = new Date(now.getTime() - 6 * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
  const dfs = providerTotals(usageRes.value, "dataforseo", since7);
  const claude = providerTotals(usageRes.value, "anthropic", since7);
  const liteAi = providerTotals(usageRes.value, "litescrape", since7);
  const lite = liteRes.ok ? liteScrapeStatus(liteRes.value.samples, liteRes.value.calls7d, now) : null;
  const balance = dfsRes.ok ? dfsRes.value : null;
  const dfsRunway = balance ? runwayDays(balance.usd, dfs.usd7) : null;
  const dfsLow = balance !== null && balance.usd < DATAFORSEO_LOW_USD;
  const liteLow = lite?.level === "warn" || lite?.level === "bad";

  return (
    <div className="g3 providers">
      <Card
        title="DataForSEO"
        sub="Pytania do ChatGPT"
        actions={balance ? <Pill tone={dfsLow ? "bad" : "good"} dot>{dfsLow ? "doładuj" : "w porządku"}</Pill> : <Pill tone="neutral">saldo nieznane</Pill>}
      >
        <StatTile label="Saldo" value={balance ? formatUsd(balance.usd) : "-"} note={balance ? `sprawdzone ${formatWhen(balance.checkedAt, now)}; starczy na ${days(dfsRunway)}` : "robot sprawdza saldo co godzinę"} />
        <StatTile label="Zapytania, 30 dni" value={formatInt(dfs.calls)} note={`z błędem: ${formatInt(dfs.failed)}`} />
        <StatTile label="Koszt, 30 dni" value={formatUsd(dfs.usd)} note={`z tego ostatnie 7 dni: ${formatUsd(dfs.usd7)}`} />
        <p className="small mt-16"><a href="https://app.dataforseo.com/api-dashboard" target="_blank" rel="noreferrer">Panel DataForSEO (doładowanie)</a></p>
      </Card>
      <Card
        title="LiteScrape"
        sub="Gemini, Google AI, Bing oraz robot katalogu"
        actions={lite && lite.remaining !== null ? <Pill tone={liteLow ? "bad" : "good"} dot>{liteLow ? "kończy się" : "w porządku"}</Pill> : <Pill tone="neutral">saldo nieznane</Pill>}
      >
        <StatTile label="Zostało zapytań" value={lite?.remaining === null || !lite ? "-" : formatInt(lite.remaining)} note={lite?.usd == null ? undefined : `ok. ${formatUsd(lite.usd)}; starczy na ${days(lite.daysLeft)}`} />
        <StatTile label="Zużycie na dobę" value={lite ? formatInt(lite.perDay) : "-"} note="cały robot, nie tylko pomiar AI" />
        <StatTile label="W pomiarze AI, 30 dni" value={formatInt(liteAi.calls)} note={`z błędem: ${formatInt(liteAi.failed)}; koszt ok. ${formatUsd(liteAi.usd)}`} />
      </Card>
      <Card title="Claude" sub="API Anthropic (model Haiku, jedno wyszukiwanie)" actions={<Pill tone="neutral">saldo w Anthropic</Pill>}>
        <StatTile label="Zapytania, 30 dni" value={formatInt(claude.calls)} note={`z błędem: ${formatInt(claude.failed)}`} />
        <StatTile label="Koszt, 30 dni (szacunek)" value={formatUsd(claude.usd)} note={`z tego ostatnie 7 dni: ${formatUsd(claude.usd7)}`} />
        <StatTile label="Koszt jednego pytania" value={claude.calls - claude.failed > 0 ? `${(claude.usd / (claude.calls - claude.failed)).toFixed(3).replace(".", ",")} USD` : "-"} note="średnio" />
        <p className="small mt-16"><a href="https://platform.claude.com/settings/billing" target="_blank" rel="noreferrer">Saldo i faktury w Anthropic</a></p>
      </Card>
    </div>
  );
}
