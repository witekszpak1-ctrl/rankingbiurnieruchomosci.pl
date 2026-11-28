/**
 * Harmonogram automatu: kiedy co się uruchamia i kiedy następny raz. Stałe odpowiadają plikom w .github/workflows/
 * (cron w czasie UTC) i zaplanowanemu zadaniu Claude (czas polski). Przy zmianie pliku workflow zmień też tu:
 *  - pipeline.yml      cron "17 * * * *"  (co godzinę o :17, szukanie i weryfikacja)
 *  - import.yml        cron "47 * * * *"  (co godzinę o :47, zapis opisów w bazie)
 *  - offers.yml        cron "7 5 * * *"   (codziennie 5:07 UTC)
 *  - geo-measure.yml   cron "41 3 * * 1"  (poniedziałek 3:41 UTC)
 *  - collect-sample.yml  tylko ręcznie (workflow_dispatch)
 *  - sesje Claude: 6:41, 13:41 i 20:41 czasu polskiego
 * "Następne uruchomienie" liczymy po stronie serwera w strefie Europe/Warsaw.
 */

export const SCHEDULE_TZ = "Europe/Warsaw";
const MIN = 60_000;

export type ScheduleSpec =
  | { kind: "hourly"; minute: number }
  | { kind: "utc_daily"; hour: number; minute: number }
  | { kind: "utc_weekly"; weekday: number; hour: number; minute: number }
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
};

export const SCHEDULE: ScheduleItem[] = [
  { key: "pipeline", label: "Szukanie i weryfikacja firm", what: "Szukanie firm w Google, sprawdzanie stron, weryfikacja w rejestrach, przygotowanie danych do opisu i publikacja.", when: "co godzinę o :17", spec: { kind: "hourly", minute: 17 }, stages: ["search", "discover", "probe", "verify", "crawl_deep", "bundle", "publish", "contacts"] },
  { key: "import", label: "Zapis opisów w bazie", what: "Opisy napisane przez Claude są sprawdzane i zapisywane w bazie.", when: "co godzinę o :47", spec: { kind: "hourly", minute: 47 }, stages: ["import"] },
  { key: "sessions", label: "Pisanie opisów (Claude)", what: "Sesja Claude pisze opisy firm z kolejki i szuka firm w kolejnych miastach.", when: "codziennie 6:41, 13:41 i 20:41", spec: { kind: "warsaw_daily", times: [[6, 41], [13, 41], [20, 41]] }, stages: ["claude_session"] },
  { key: "offers", label: "Oferty i dane firm", what: "Oferty ze stron firm, kontakty i oceny z Map Google.", when: "codziennie o 5:07 UTC (6:07 lub 7:07 czasu polskiego)", spec: { kind: "utc_daily", hour: 5, minute: 7 }, stages: ["offers", "google_reviews"] },
  { key: "measure", label: "Pomiar widoczności w AI", what: "Tygodniowe pytania do sztucznej inteligencji o firmy i portale.", when: "w poniedziałki o 3:41 UTC (4:41 lub 5:41 czasu polskiego)", spec: { kind: "utc_weekly", weekday: 1, hour: 3, minute: 41 }, stages: ["geo-measure"] },
  { key: "collect", label: "Zbieranie nowej branży", what: "Pierwsze zebranie firm dla nowej branży. Uruchamiane ręcznie, więc nie ma następnego terminu.", when: "tylko ręcznie", spec: { kind: "manual" }, stages: [] },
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
