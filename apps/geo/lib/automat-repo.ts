import { query } from "./db";
import type { QueueStatus, StatusRun } from "./automat-status";
import { safely } from "./master-repo";

/**
 * Zapytania karty "Co się dzieje teraz". Przebiegi z widoku geo.v_pipeline_runs (0005), kolejki opisów z geo.v_automat_queue
 * (0009; gdy jej brak, karta działa dalej bez kolejek opisów). Tylko odczyt, bez płatnych zapytań.
 */

export const MIGRATION_0009_HINT =
  "Kolejki opisów wymagają migracji db/geo/0009_automat_status.sql (właściciel bazy: npm run migrate w apps/geo z GEO_MIGRATE_URL). Do tego czasu pokazujemy przebiegi robota bez liczb kolejek opisów.";

type RunSql = { id: string; stage: string; vertical: string | null; status: string; started_at: Date; finished_at: Date | null; counts: Record<string, unknown>; error: string | null };

function mapRun(r: RunSql): StatusRun {
  return { id: r.id, stage: r.stage, vertical: r.vertical, status: r.status, startedAt: r.started_at, finishedAt: r.finished_at, counts: r.counts ?? {}, error: r.error };
}

/** Zawężenie do branży: pusta branża w przebiegach to nieruchomości. Slug przechodzi przez parametr zapytania. */
const SCOPE = `($1::text is null or coalesce(vertical, 'nieruchomosci') = $1)`;

export type AutomatData = {
  running: StatusRun[];
  lastPerStage: StatusRun[];
  recent: StatusRun[];
  failed24h: { stage: string; count: number }[];
  domainsToProbe: number;
  domainsToVerify: number;
  lastMeasuredAt: Date | null;
  verticalNames: Record<string, string>;
  queue: QueueStatus | null;
  queueMissing: boolean;
};

export async function loadAutomatData(scope: string | null): Promise<AutomatData> {
  const p = [scope];
  const [running, last, recent, failed, stats, measured, names] = await Promise.all([
    query<RunSql>(`select * from geo.v_pipeline_runs where status = 'running' and started_at > now() - interval '3 days' and ${SCOPE} order by started_at desc limit 20`, p),
    query<RunSql>(`select distinct on (stage) * from geo.v_pipeline_runs where started_at > now() - interval '30 days' and ${SCOPE} order by stage, started_at desc`, p),
    query<RunSql>(`select * from geo.v_pipeline_runs where started_at > now() - interval '24 hours' and ${SCOPE} order by started_at desc limit 60`, p),
    query<{ stage: string; count: number }>(`select stage, count(*)::int as count from geo.v_pipeline_runs where status = 'failed' and coalesce((counts->>'time_limit')::int, 0) = 0 and started_at > now() - interval '24 hours' and ${SCOPE} group by stage order by 2 desc, 1`, p),
    query<{ probe: number; verify: number }>(`select coalesce(sum(domains_queue_probe), 0)::int as probe, coalesce(sum(domains_queue_verify), 0)::int as verify from geo.v_portal_stats where $1::text is null or slug = $1`, p),
    query<{ at: Date | null }>(`select max(requested_at) as at from geo.measurements where status = 'done'`),
    query<{ slug: string; name: string }>(`select slug, coalesce(nullif(domain, ''), name) as name from geo.portals`),
  ]);
  const q = await safely(() =>
    query<{ describe_pending: number; describe_claimed: number; described_total: number; described_24h: number; last_described_at: Date | null; last_imported_at: Date | null }>(
      `select coalesce(sum(describe_pending), 0)::int as describe_pending, coalesce(sum(describe_claimed), 0)::int as describe_claimed,
              coalesce(sum(described_total), 0)::int as described_total, coalesce(sum(described_24h), 0)::int as described_24h,
              max(last_described_at) as last_described_at, max(last_imported_at) as last_imported_at
         from geo.v_automat_queue where $1::text is null or vertical = $1`,
      p,
    ),
  );
  const qr = q.ok ? q.value[0] : null;
  return {
    running: running.map(mapRun), lastPerStage: last.map(mapRun), recent: recent.map(mapRun), failed24h: failed,
    domainsToProbe: stats[0]?.probe ?? 0, domainsToVerify: stats[0]?.verify ?? 0, lastMeasuredAt: measured[0]?.at ?? null,
    verticalNames: Object.fromEntries(names.map((n) => [n.slug, n.name])),
    queue: qr ? { describePending: qr.describe_pending, describeClaimed: qr.describe_claimed, describedTotal: qr.described_total, described24h: qr.described_24h, lastDescribedAt: qr.last_described_at, lastImportedAt: qr.last_imported_at } : null,
    queueMissing: !q.ok,
  };
}
