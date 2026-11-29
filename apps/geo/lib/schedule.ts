/**
 * Harmonogram automatu: kiedy co się uruchamia i kiedy następny raz. Stałe odpowiadają plikom w .github/workflows/
 * (cron w czasie UTC) i zaplanowanym zadaniom Claude. Przy zmianie harmonogramu zmień też tu:
 *  - pipeline.yml        cron "17 * * * *"  (co godzinę o :17, szukanie i weryfikacja biur nieruchomości)
 *  - import.yml          cron "47 * * * *"  (co godzinę o :47, zapis opisów w bazie) oraz po każdym pisaniu opisów
 *  - offers.yml          cron "7 5 * * *"   (codziennie 5:07 UTC)
 *  - geo-measure.yml     cron "41 3 * * 1"  (poniedziałek 3:41 UTC)
 *  - collect-sample.yml  zbieranie firm dla portalu: uruchamia je główne zadanie Claude co 4 godziny o :26 UTC
 *                        (0, 4, 8, 12, 16, 20), tylko gdy czeka mniej niż 90 firm do opisu i opisanych jest mniej niż 300.
 *                        Zapas: collect-scheduled.yml, co 6 godzin o :13 UTC (cron 13, każda szósta godzina)
 *  - opisy (Claude Sonnet): jedno zaplanowane zadanie na portal, co 4 godziny, na koniec uruchamia import.yml:
 *      rachunkowe :17 o 1,5,9,13,17,21 UTC; oze :47 o 1,5,9,13,17,21 UTC;
 *      remonty :17 o 2,6,10,14,18,22 UTC; budowlane :47 o 2,6,10,14,18,22 UTC;
 *      warsztaty :17 o 3,7,11,15,19,23 UTC; przeprowadzki :47 o 3,7,11,15,19,23 UTC;
 *      weterynarze :17 o 0,4,8,12,16,20 UTC; nieruchomosci 6:41, 13:41 i 20:41 czasu polskiego
 * "Następne uruchomienie" liczymy po stronie serwera, pokazujemy w strefie Europe/Warsaw.
 */

export const SCHEDULE_TZ = "Europe/Warsaw";
const MIN = 60_000;

export type ScheduleSpec =
  | { kind: "hourly"; minute: number }
  | { kind: "utc_daily"; hour: number; minute: number }
  | { kind: "utc_weekly"; weekday: number; hour: number; minute: number }
  /** Codziennie o podanej minucie w wybranych godzinach UTC (np. co 4 godziny). */
  | { kind: "utc_hours"; minute: number; hours: number[] }
  | { kind: "warsaw_daily"; times: [number, number][] }
  | { kind: "manual" };

export type ScheduleItem = {
  key: string;
  label: string;
  what: string;
  when: string;
  spec: ScheduleSpec;
  /** Etapy w przebiegach, z których bierzemy "ostatnio". */
  stages: string[];
  /** Gdy ustawione, termin różni się między portalami: pokazujemy najbliższy z nich (spec jest wtedy pomijany). */
  portalSpecs?: Record<string, ScheduleSpec>;
};

const REAL_ESTATE = "nieruchomosci";
const PIPELINE_STAGES = ["search", "discover", "probe", "verify", "crawl_deep", "bundle"];

/** Pisanie opisów przez Claude (Sonnet): jedno zaplanowane zadanie na portal. Godziny w UTC. */
export const DESCRIBE_SCHEDULE: Record<string, ScheduleSpec> = {
  rachunkowe: { kind: "utc_hours", minute: 17, hours: [1, 5, 9, 13, 17, 21] },
  oze: { kind: "utc_hours", minute: 47, hours: [1, 5, 9, 13, 17, 21] },
  remonty: { kind: "utc_hours", minute: 17, hours: [2, 6, 10, 14, 18, 22] },
  budowlane: { kind: "utc_hours", minute: 47, hours: [2, 6, 10, 14, 18, 22] },
  warsztaty: { kind: "utc_hours", minute: 17, hours: [3, 7, 11, 15, 19, 23] },
  przeprowadzki: { kind: "utc_hours", minute: 47, hours: [3, 7, 11, 15, 19, 23] },
  weterynarze: { kind: "utc_hours", minute: 17, hours: [0, 4, 8, 12, 16, 20] },
  [REAL_ESTATE]: { kind: "warsaw_daily", times: [[6, 41], [13, 41], [20, 41]] },
};

/** Zbieranie firm dla portalu (collect-sample.yml): startuje je główne zadanie Claude co 4 godziny o :26 UTC. */
export const COLLECT_SPEC: ScheduleSpec = { kind: "utc_hours", minute: 26, hours: [0, 4, 8, 12, 16, 20] };

export const SCHEDULE: ScheduleItem[] = [
  { key: "pipeline", label: "Szukanie i weryfikacja firm", what: "Szukanie firm w Google, sprawdzanie stron, weryfikacja w rejestrach, przygotowanie danych do opisu i publikacja.", when: "co godzinę o :17", spec: { kind: "hourly", minute: 17 }, stages: ["search", "discover", "probe", "verify", "crawl_deep", "bundle", "publish", "contacts"] },
  { key: "import", label: "Zapis opisów w bazie", what: "Opisy napisane przez Claude są sprawdzane i zapisywane w bazie.", when: "co godzinę o :47", spec: { kind: "hourly", minute: 47 }, stages: ["import"] },
  { key: "sessions", label: "Pisanie opisów (Claude)", what: "Claude pisze opisy firm z kolejki, osobno dla każdego portalu. Po każdym pisaniu opisów od razu zapisujemy je w bazie.", when: "osobno dla każdego portalu, co 4 godziny", spec: { kind: "manual" }, portalSpecs: DESCRIBE_SCHEDULE, stages: ["claude_session"] },
  { key: "offers", label: "Oferty i dane firm", what: "Oferty ze stron firm, kontakty i oceny z Map Google.", when: "codziennie o 5:07 UTC (6:07 lub 7:07 czasu polskiego)", spec: { kind: "utc_daily", hour: 5, minute: 7 }, stages: ["offers", "google_reviews"] },
  { key: "measure", label: "Pomiar widoczności w AI", what: "Tygodniowe pytania do sztucznej inteligencji o firmy i portale.", when: "w poniedziałki o 3:41 UTC (4:41 lub 5:41 czasu polskiego)", spec: { kind: "utc_weekly", weekday: 1, hour: 3, minute: 41 }, stages: ["geo-measure"] },
  { key: "collect", label: "Zbieranie nowych firm", what: "Szukanie firm w Google, sprawdzanie stron, weryfikacja w rejestrach i przygotowanie danych do opisu. Uruchamia się tylko dla portali, którym brakuje firm do opisu.", when: "co 4 godziny (gdy brakuje firm do opisu)", spec: COLLECT_SPEC, stages: PIPELINE_STAGES },
];

function offsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: SCHEDULE_TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUtc - Math.floor(at.getTime() / MIN) * MIN) / MIN);
}

/** Chwila odpowiadająca godzinie h:m czasu polskiego w dniu (rok, miesiąc 1-12, dzień). */
export function warsawAt(y: number, mo: number, d: number, h: number, m: number): Date {
  const guess = Date.UTC(y, mo - 1, d, h, m);
  return new Date(guess - offsetMinutes(new Date(guess)) * MIN);
}

function warsawDay(at: Date): { y: number; mo: number; d: number } {
  const [y, mo, d] = at.toLocaleDateString("sv-SE", { timeZone: SCHEDULE_TZ }).split("-").map(Number);
  return { y, mo, d };
}

/** Najbliższe uruchomienie ściśle po `now`; null dla uruchamiania ręcznego. */
export function nextRun(spec: ScheduleSpec, now: Date = new Date()): Date | null {
  const t = now.getTime();
  switch (spec.kind) {
    case "manual":
      return null;
    case "hourly": {
      const base = new Date(t);
      base.setUTCMinutes(spec.minute, 0, 0);
      return base.getTime() > t ? base : new Date(base.getTime() + 60 * MIN);
    }
    case "utc_daily": {
      for (let i = 0; i < 3; i++) {
        const c = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i, spec.hour, spec.minute);
        if (c > t) return new Date(c);
      }
      return null;
    }
    case "utc_weekly": {
      for (let i = 0; i < 9; i++) {
        const c = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i, spec.hour, spec.minute));
        if (c.getUTCDay() === spec.weekday && c.getTime() > t) return c;
      }
      return null;
    }
    case "utc_hours": {
      const hours = [...spec.hours].sort((a, b) => a - b);
      for (let i = 0; i < 3; i++) {
        for (const h of hours) {
          const c = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i, h, spec.minute);
          if (c > t) return new Date(c);
        }
      }
      return null;
    }
    case "warsaw_daily": {
      const { y, mo, d } = warsawDay(now);
      for (let i = 0; i < 3; i++) {
        const cands = spec.times.map(([h, m]) => warsawAt(y, mo, d + i, h, m)).sort((a, b) => a.getTime() - b.getTime());
        const hit = cands.find((c) => c.getTime() > t);
        if (hit) return hit;
      }
      return null;
    }
  }
}

const WEEKDAY = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];

/** "dziś 14:17", "jutro 6:41", "poniedziałek 28.11 o 05:41", "wczoraj 21:40", liczone w strefie Europe/Warsaw. */
export function formatWhen(at: Date | string | null | undefined, now: Date = new Date()): string {
  if (!at) return "brak";
  const date = at instanceof Date ? at : new Date(at);
  if (Number.isNaN(date.getTime())) return "brak";
  const time = date.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: SCHEDULE_TZ });
  const key = (x: Date) => x.toLocaleDateString("sv-SE", { timeZone: SCHEDULE_TZ });
  const dayDiff = Math.round((Date.parse(key(date)) - Date.parse(key(now))) / 86_400_000);
  if (dayDiff === 0) return `dziś ${time}`;
  if (dayDiff === 1) return `jutro ${time}`;
  if (dayDiff === -1) return `wczoraj ${time}`;
  const dm = date.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", timeZone: SCHEDULE_TZ });
  const wd = WEEKDAY[new Date(`${key(date)}T12:00:00Z`).getUTCDay()];
  return dayDiff > 0 && dayDiff < 7 ? `${wd} ${dm} o ${time}` : `${dm} o ${time}`;
}

/** Godziny uruchomień (czas polski, obowiązujący w chwili `now`) dla specyfikacji o stałych godzinach UTC. */
function polishTimes(spec: { minute: number; hours: number[] }, now: Date): string {
  const off = offsetMinutes(now);
  const mins = spec.hours.map((h) => (((h * 60 + spec.minute + off) % 1440) + 1440) % 1440).sort((a, b) => a - b);
  return mins.map((m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`).join(", ");
}

/** Opis terminu po polsku, np. "co 4 godziny: 3:17, 7:17, ... (czas polski)". */
function whenText(spec: ScheduleSpec, now: Date): string {
  if (spec.kind === "utc_hours") return `co 4 godziny: ${polishTimes(spec, now)} (czas polski)`;
  if (spec.kind === "warsaw_daily") return `codziennie ${spec.times.map(([h, m]) => `${h}:${String(m).padStart(2, "0")}`).join(", ")} (czas polski)`;
  return "";
}

/** Pozycje harmonogramu dotyczące jednego portalu, z jego własnymi godzinami. */
export function scheduleForPortal(slug: string, now: Date = new Date()): ScheduleItem[] {
  const out: ScheduleItem[] = [];
  const base = (key: string) => SCHEDULE.find((i) => i.key === key)!;
  if (slug === REAL_ESTATE) out.push(base("pipeline"));
  const describe = DESCRIBE_SCHEDULE[slug];
  if (describe) out.push({ ...base("sessions"), when: whenText(describe, now), spec: describe, portalSpecs: undefined });
  if (slug !== REAL_ESTATE) out.push({ ...base("collect"), when: `${whenText(COLLECT_SPEC, now)}, gdy brakuje firm do opisu` });
  out.push(base("import"), base("offers"), base("measure"));
  return out;
}
