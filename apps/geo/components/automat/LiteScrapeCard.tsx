import { Card, Pill, StatTile } from "@/components/ui/ui";
import { formatInt } from "@/lib/chart";
import { liteScrapeStatus, type Level } from "@/lib/litescrape-status";
import { formatUsd } from "@/lib/master";
import { loadLiteScrapeBalance, safely } from "@/lib/master-repo";
import { formatWhen } from "@/lib/schedule";

const TONE: Record<Level, "good" | "warn" | "bad" | "neutral"> = { ok: "good", warn: "warn", bad: "bad", unknown: "neutral" };
const LABEL: Record<Level, string> = { ok: "w porządku", warn: "kończy się", bad: "brak", unknown: "nieznane" };

/** Saldo i finanse LiteScrape. `compact`: tylko ostrzeżenie (nic nie pokazuje, gdy jest w porządku). */
export async function LiteScrapeCard({ compact = false }: { compact?: boolean }) {
  const res = await safely(loadLiteScrapeBalance);
  if (!res.ok) return compact ? null : <p className="note">Saldo LiteScrape będzie widoczne po zastosowaniu db/geo/0010_panel_robot.sql.</p>;
  const now = new Date();
  const s = liteScrapeStatus(res.value.samples, res.value.calls7d, now);
  if (compact) return s.level === "warn" || s.level === "bad" ? <p className="error" role="alert">{s.message}</p> : null;
  return (
    <Card className="mt-16" title="LiteScrape: saldo i koszty" sub={s.checkedAt ? `Sprawdzone ${formatWhen(s.checkedAt, now)} (czas tajski)` : "Czeka na pierwsze sprawdzenie"}>
      <p className={s.level === "warn" || s.level === "bad" ? "error" : "muted"} role={s.level === "bad" ? "alert" : undefined}>
        <Pill tone={TONE[s.level]} dot>{LABEL[s.level]}</Pill> {s.message}
      </p>
      <div className="g4">
        <StatTile icon="wallet" tone={s.level === "ok" ? "good" : "warn"} label="Zostało zapytań" value={s.remaining === null ? "-" : formatInt(s.remaining)} note={s.usd === null ? undefined : `ok. ${formatUsd(s.usd)}`} />
        <StatTile icon="bolt" label="Zużycie na dobę" value={formatInt(Math.round(s.perDay))} note="z ostatnich próbek salda" />
        <StatTile icon="eye" label="Starczy na" value={s.daysLeft === null ? "-" : `${Math.floor(s.daysLeft)} dni`} note="przy obecnym tempie" />
      </div>
    </Card>
  );
}
