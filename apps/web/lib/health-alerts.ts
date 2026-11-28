/**
 * Alerty na górze panelu: co nie działa i od kiedy. Liczone z bazy przy każdym wejściu na Przegląd, bez osobnego automatu,
 * więc pokażą się nawet wtedy, gdy automat w ogóle się nie uruchamia.
 */
import { brandScope, domainScope, runScope } from "./admin-scope";
import { query } from "./db";

export type HealthAlert = { level: "bad" | "warn"; text: string; href?: string };

const DESCRIBE_MAX_HOURS = 14; // sesje opisów są 3 razy dziennie, co 7-10 godzin
const PIPELINE_MAX_HOURS = 6;

type Row = {
  pending: string;
  last_described: string | null;
  last_session: string | null;
  last_run: string | null;
  failed: { stage: string; n: number }[] | null;
};

const hoursSince = (iso: string | null, now: number) => (iso ? (now - new Date(iso).getTime()) / 3_600_000 : null);
const hoursText = (h: number) => (h >= 48 ? `${Math.floor(h / 24)} dni` : `${Math.floor(h)} godz.`);

export function buildAlerts(row: Row, now = Date.now()): HealthAlert[] {
  const alerts: HealthAlert[] = [];
  const pending = Number(row.pending) || 0;
  const described = hoursSince(row.last_described, now);
  if (pending > 0 && (described == null || described > DESCRIBE_MAX_HOURS)) {
    alerts.push({
      level: "bad",
      text: `Opisy nie powstają${described != null ? ` od ${hoursText(described)}` : ""}, a czeka ${pending} firm. Sesja Claude się nie uruchamia albo nie ma dostępu do kolejki.`,
      href: "/admin/runs",
    });
  }
  const session = hoursSince(row.last_session, now);
  if (session == null || session > DESCRIBE_MAX_HOURS) {
    alerts.push({
      level: "bad",
      text: `Brak raportu sesji Claude${session != null ? ` od ${hoursText(session)}` : ""}. Zaplanowane pisanie opisów nie działa.`,
      href: "/admin/runs",
    });
  }
  const run = hoursSince(row.last_run, now);
  if (run == null || run > PIPELINE_MAX_HOURS) {
    alerts.push({
      level: "bad",
      text: `Automat (szukanie, sprawdzanie stron, publikacja) nie działał${run != null ? ` od ${hoursText(run)}` : ""}.`,
      href: "/admin/runs",
    });
  }
  const failed = (row.failed ?? []).filter((f) => f.n > 0);
  if (failed.length) {
    alerts.push({
      level: "warn",
      text: `Błędy kroków automatu w ostatniej dobie: ${failed.map((f) => `${f.stage} (${f.n})`).join(", ")}.`,
      href: "/admin/runs",
    });
  }
  return alerts;
}

export async function getHealthAlerts(): Promise<HealthAlert[]> {
  const queueScope = `((qi.brand_id is not null and ${brandScope("qi.brand_id")})
       or (qi.brand_id is null and exists (select 1 from domains d where d.id = qi.domain_id and ${domainScope("d")})))`;
  const rows = await query<Row>(
    `select
       (select count(*) from queue_items qi where qi.type = 'describe' and qi.status = 'pending' and ${queueScope}) as pending,
       (select max(qi.updated_at) from queue_items qi where qi.type = 'describe' and qi.status = 'done' and ${queueScope}) as last_described,
       (select max(started_at) from pipeline_runs r where stage = 'claude_session' and status = 'ok' and ${runScope("r")}) as last_session,
       (select max(started_at) from pipeline_runs r where stage <> 'claude_session' and ${runScope("r")}) as last_run,
       (select json_agg(json_build_object('stage', stage, 'n', n)) from (
          select stage, count(*)::int as n from pipeline_runs r
           where status = 'failed' and started_at > now() - interval '24 hours' and ${runScope("r")} group by stage) f) as failed`,
  );
  return rows[0] ? buildAlerts(rows[0]) : [];
}
