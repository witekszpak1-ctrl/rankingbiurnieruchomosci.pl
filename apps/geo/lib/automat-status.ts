/**
 * Karta "Co się dzieje teraz": czyste funkcje budujące zdania stanu automatu z danych przebiegów i kolejek.
 * Bez dostępu do bazy (zapytania są w automat-repo.ts), dzięki czemu da się je testować.
 */
import { ageHours, formatAge } from "./master";
import { SCHEDULE, formatWhen, nextRun, scheduleForPortal, type ScheduleItem } from "./schedule";
import { plural, resultSentence, stageLabel } from "./stages";

/** Opisy nie powstają dłużej niż tyle godzin przy niepustej kolejce: sesje są 3 razy dziennie (przerwa do 11 godz.). */
export const DESCRIBE_MAX_HOURS = 14;
/** Robot (godzinowe zadanie na serwerze) nie działał dłużej niż tyle godzin. */
export const ROBOT_MAX_HOURS = 6;
/** Przebieg w toku dłuższy niż tyle godzin uznajemy za podejrzany. */
export const RUNNING_SUSPECT_HOURS = 3;

export type StatusRun = { id: string; stage: string; vertical: string | null; status: string; startedAt: Date; finishedAt: Date | null; counts: Record<string, unknown>; error: string | null };

export type QueueStatus = {
  describePending: number;
  describeClaimed: number;
  describedTotal: number;
  described24h: number;
  lastDescribedAt: Date | null;
  lastImportedAt: Date | null;
};

export type AutomatInput = {
  now?: Date;
  /** Wynik zawężenia: slug branży albo null dla całości. */
  scope: string | null;
  running: StatusRun[];
  lastPerStage: StatusRun[];
  recent: StatusRun[];
  failed24h: { stage: string; count: number }[];
  queue: QueueStatus | null;
  domainsToProbe: number;
  domainsToVerify: number;
  lastMeasuredAt: Date | null;
  verticalNames?: Record<string, string>;
};

export type AutomatAlert = { key: string; tone: "bad" | "warn"; text: string };

const REAL_ESTATE = "nieruchomosci";

function hoursText(h: number): string {
  return h >= 48 ? `${Math.floor(h / 24)} dni` : `${Math.floor(h)} godz.`;
}

export function runWhere(r: StatusRun, names?: Record<string, string>): string {
  const v = r.vertical ?? REAL_ESTATE;
  return names?.[v] ?? v;
}

/** Przebieg zatrzymany przez limit czasu zadania (robot zapisuje wtedy w liczbach `time_limit`). To nie błąd: szukanie ma
 * celowo limit minut, a wyniki zebrane do tej chwili zostają w bazie. */
export function stoppedByTimeLimit(r: Pick<StatusRun, "status" | "counts">): boolean {
  return r.status === "failed" && Number(r.counts?.time_limit ?? 0) > 0;
}

/** Jedno zdanie o przebiegu: "Szukanie firm w Google: znaleziono 44 nowe strony". */
export function runSentence(r: StatusRun, now: Date = new Date()): string {
  const label = stageLabel(r.stage);
  if (r.status === "running") return `${label}: trwa od ${formatWhen(r.startedAt, now)}`;
  if (stoppedByTimeLimit(r)) return `${label}: zatrzymane po limicie czasu, zrobione do tej chwili jest zapisane`;
  if (r.status === "failed") return `${label}: zakończone błędem${r.error ? ` (${r.error.slice(0, 140)})` : ""}`;
  const res = resultSentence(r.stage, r.counts);
  return res ? `${label}: ${res}` : `${label}: zakończone`;
}

/** Alerty zwykłym językiem, jak w panelu nieruchomości. */
export function buildAutomatAlerts(i: AutomatInput): AutomatAlert[] {
  const now = i.now ?? new Date();
  const out: AutomatAlert[] = [];
  const realEstate = i.scope === null || i.scope === REAL_ESTATE;

  const q = i.queue;
  if (q && q.describePending > 0) {
    const h = ageHours(q.lastDescribedAt, now);
    if (h === null || h > DESCRIBE_MAX_HOURS) {
      out.push({ key: "describe-stuck", tone: "bad", text: `Opisy nie powstają${h !== null ? ` od ${hoursText(h)}` : ""}, a czeka ${q.describePending} ${plural(q.describePending, "firma", "firmy", "firm")}. Sesja Claude się nie uruchamia albo nie ma dostępu do kolejki.` });
    }
  }

  if (realEstate) {
    const session = i.lastPerStage.find((r) => r.stage === "claude_session" && r.status !== "failed");
    const hs = ageHours(session?.startedAt ?? null, now);
    if (hs === null || hs > DESCRIBE_MAX_HOURS) {
      out.push({ key: "no-session", tone: "bad", text: `Brak sesji Claude${hs !== null ? ` od ${hoursText(hs)}` : ""}. Zaplanowane pisanie opisów nie działa.` });
    }
    const robot = i.lastPerStage.filter((r) => r.stage !== "claude_session" && r.stage !== "geo-measure");
    const last = robot.reduce<Date | null>((m, r) => (m === null || r.startedAt > m ? r.startedAt : m), null);
    const hr = ageHours(last, now);
    if (hr === null || hr > ROBOT_MAX_HOURS) {
      out.push({ key: "robot-idle", tone: "bad", text: `Robot (szukanie, sprawdzanie stron, publikacja) nie działał${hr !== null ? ` od ${hoursText(hr)}` : ""}.` });
    }
  }

  const failedTotal = i.failed24h.reduce((s, f) => s + f.count, 0);
  if (failedTotal > 0) {
    out.push({ key: "failed", tone: "warn", text: `Przebieg zakończył się błędem w ostatniej dobie (${failedTotal}): ${i.failed24h.map((f) => `${stageLabel(f.stage)} (${f.count})`).join(", ")}.` });
  }

  for (const r of i.running) {
    const h = ageHours(r.startedAt, now);
    if (h !== null && h > RUNNING_SUSPECT_HOURS) {
      out.push({ key: `running-long-${r.id}`, tone: "warn", text: `${stageLabel(r.stage)} trwa już ${hoursText(h)}. Możliwe, że przebieg się zawiesił.` });
    }
  }
  return out;
}

export type TimelineItem = { at: Date; tone: "good" | "bad" | "warn"; text: string };

/** Oś zdarzeń z ostatnich 24 godzin, od najnowszych. */
export function buildTimeline(i: AutomatInput, max = 20): TimelineItem[] {
  const now = i.now ?? new Date();
  const items: TimelineItem[] = i.recent
    .filter((r) => now.getTime() - r.startedAt.getTime() <= 24 * 3_600_000)
    .map((r) => ({
      at: r.startedAt,
      tone: stoppedByTimeLimit(r) ? ("warn" as const) : r.status === "failed" ? ("bad" as const) : r.status === "running" ? ("warn" as const) : ("good" as const),
      text: `${runSentence(r, now)}${i.scope === null ? ` (${runWhere(r, i.verticalNames)})` : ""}`,
    }));
  if (i.queue?.lastDescribedAt && i.queue.described24h > 0 && now.getTime() - i.queue.lastDescribedAt.getTime() <= 24 * 3_600_000) {
    items.push({ at: i.queue.lastDescribedAt, tone: "good", text: `Napisane opisy w ostatniej dobie: ${i.queue.described24h}` });
  }
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, max);
}

export type ScheduleRow = { key: string; label: string; what: string; when: string; limit: string; last: Date | null; lastStatus: string | null; next: Date | null; nextText: string; lastText: string };

/** Harmonogram z ostatnim i następnym uruchomieniem (godziny w czasie tajskim). */
export function buildScheduleRows(i: AutomatInput, items?: ScheduleItem[]): ScheduleRow[] {
  const now = i.now ?? new Date();
  items ??= i.scope ? scheduleForPortal(i.scope, now) : SCHEDULE;
  return items.map((it) => {
    const runs = i.lastPerStage.filter((r) => it.stages.includes(r.stage));
    const lastRun = runs.reduce<StatusRun | null>((m, r) => (m === null || r.startedAt > m.startedAt ? r : m), null);
    let last = lastRun?.startedAt ?? null;
    let lastStatus = lastRun?.status ?? null;
    if (it.key === "measure") { last = i.lastMeasuredAt; lastStatus = last ? "ok" : null; }
    if (it.key === "import" && i.queue?.lastImportedAt && (last === null || i.queue.lastImportedAt > last)) { last = i.queue.lastImportedAt; lastStatus = "ok"; }
    let next = nextRun(it.spec, now);
    let portalNote = "";
    if (it.portalSpecs) {
      // Termin różni się między portalami: bierzemy najbliższy i mówimy, którego portalu dotyczy.
      next = null;
      for (const [slug, spec] of Object.entries(it.portalSpecs)) {
        const n = nextRun(spec, now);
        if (n && (next === null || n < next)) { next = n; portalNote = i.verticalNames?.[slug] ?? slug; }
      }
    }
    return {
      key: it.key, label: it.label, what: it.what, when: it.when, limit: it.limit ?? "", last, lastStatus, next,
      nextText: next ? `${formatWhen(next, now)}${portalNote ? ` (${portalNote})` : ""}` : "tylko ręcznie",
      lastText: last ? `${formatWhen(last, now)} (${formatAge(ageHours(last, now))})` : "brak",
    };
  });
}

/** Zdanie o tym, co dzieje się w tej chwili. */
export function nowSentence(i: AutomatInput): string {
  const now = i.now ?? new Date();
  const live = i.running.filter((r) => (ageHours(r.startedAt, now) ?? 0) <= RUNNING_SUSPECT_HOURS);
  if (!live.length) return "W tej chwili nic nie jest uruchomione: robot czeka na następny termin z harmonogramu.";
  return live.map((r) => `${stageLabel(r.stage)} (od ${formatAge(ageHours(r.startedAt, now)).replace(" temu", "")})`).join("; ");
}
