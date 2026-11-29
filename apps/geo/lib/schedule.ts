/**
 * Harmonogram automatu: kiedy co się uruchamia i kiedy następny raz. Od 29.11.2026 zadania robota działają na własnym
 * serwerze (Coolify, zadania cykliczne w czasie polskim), a nie w GitHub Actions. Przy zmianie harmonogramu zmień też tu:
 *  - pipeline   co godzinę o :17 (nieruchomości: szukanie, weryfikacja, paczki do opisu, publikacja)
 *  - import     co godzinę o :47 (opisy z kolejki, kontakty i oceny nowych branż, publikacja)
 *  - offers     codziennie 5:07 czasu polskiego
 *  - collect    co 6 godzin: 0:13, 6:13, 12:13, 18:13 czasu polskiego (zbieranie firm nowych branż)
 *  - geo        monitoring AI wyłączony decyzją właściciela (29.11)
 *  - opisy (Claude Sonnet): zaplanowane zadanie na portal, co 4 godziny (godziny UTC niżej); nieruchomości 6:41,
 *    13:41 i 20:41 czasu polskiego.
 * Godziny pokazujemy w czasie tajskim (właściciel mieszka w Tajlandii).
 */

/** Strefa, w której zapisane są zadania na serwerze. */
export const SERVER_TZ = "Europe/Warsaw";
/** Strefa, w której pokazujemy godziny. */
export const SCHEDULE_TZ = "Asia/Bangkok";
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
  /** Limit na jeden przebieg (ustawiony na serwerze). */
  limit?: string;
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

/** Zbieranie firm nowych branż na serwerze: co 6 godzin o :13 czasu polskiego. */
export const COLLECT_SPEC: ScheduleSpec = { kind: "warsaw_daily", times: [[0, 13], [6, 13], [12, 13], [18, 13]] };

export const SCHEDULE: ScheduleItem[] = [
  { key: "pipeline", label: "Szukanie i weryfikacja firm", what: "Szukanie firm w Google, sprawdzanie stron, weryfikacja w rejestrach, przygotowanie danych do opisu i publikacja.", when: "co godzinę o :17", limit: "15 miast, do 450 stron firm na przebieg", spec: { kind: "hourly", minute: 17 }, stages: ["search", "discover", "probe", "verify", "crawl_deep", "bundle", "publish", "contacts"] },
  { key: "import", label: "Zapis opisów w bazie", what: "Opisy napisane przez Claude są sprawdzane i zapisywane w bazie.", when: "co godzinę o :47", limit: "do 1500 zapytań LiteScrape na przebieg", spec: { kind: "hourly", minute: 47 }, stages: ["import"] },
  { key: "sessions", label: "Pisanie opisów (Claude)", what: "Claude pisze opisy firm z kolejki, osobno dla każdego portalu. Po każdym pisaniu opisów od razu zapisujemy je w bazie.", when: "osobno dla każdego portalu, co 4 godziny", limit: "do 45 paczek opisów na turę", spec: { kind: "manual" }, portalSpecs: DESCRIBE_SCHEDULE, stages: ["claude_session"] },
  { key: "offers", label: "Oferty i dane firm", what: "Nieruchomości: oferty ze stron firm, kontakty i oceny z Map Google.", when: "codziennie o 11:07 czasu tajskiego (latem 10:07)", limit: "400 ocen, 300 ofert, 300 kontaktów", spec: { kind: "warsaw_daily", times: [[5, 7]] }, stages: ["offers", "google_reviews"] },
  { key: "measure", label: "Pomiar widoczności w AI", what: "Pytania do sztucznej inteligencji o firmy i portale.", when: "wyłączony (decyzja właściciela, 29.11)", spec: { kind: "manual" }, stages: ["geo-measure"] },
  { key: "collect", label: "Zbieranie nowych firm", what: "Nowe branże: szukanie firm w Google, sprawdzanie stron, weryfikacja w rejestrach i dane do opisu.", when: "co 6 godzin o :13 (zimą 0:13, 6:13, 12:13, 18:13 czasu tajskiego)", limit: "4 miasta i do 400 zapytań na branżę", spec: COLLECT_SPEC, stages: PIPELINE_STAGES },
];

function offsetMinutes(at: Date, timeZone: string = SERVER_TZ): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at);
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
  const [y, mo, d] = at.toLocaleDateString("sv-SE", { timeZone: SERVER_TZ }).split("-").map(Number);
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

/** "dziś 14:17", "jutro 6:41", "poniedziałek 28.11 o 05:41", "wczoraj 21:40", liczone w czasie tajskim. */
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

const clock = (minutes: number): string => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
};

/** Godziny uruchomień w czasie tajskim dla specyfikacji o stałych godzinach UTC. */
function displayTimes(spec: { minute: number; hours: number[] }, now: Date): string {
  const off = offsetMinutes(now, SCHEDULE_TZ);
  const mins = spec.hours.map((h) => (((h * 60 + spec.minute + off) % 1440) + 1440) % 1440).sort((a, b) => a - b);
  return mins.map(clock).join(", ");
}

/** Opis terminu po polsku w czasie tajskim, np. "co 4 godziny: 3:17, 7:17, ... (czas tajski)". */
function whenText(spec: ScheduleSpec, now: Date): string {
  if (spec.kind === "utc_hours") return `co 4 godziny: ${displayTimes(spec, now)} (czas tajski)`;
  if (spec.kind === "warsaw_daily") {
    const shift = offsetMinutes(now, SCHEDULE_TZ) - offsetMinutes(now, SERVER_TZ);
    const mins = spec.times.map(([h, m]) => (((h * 60 + m + shift) % 1440) + 1440) % 1440).sort((a, b) => a - b);
    return `codziennie ${mins.map(clock).join(", ")} (czas tajski)`;
  }
  return "";
}

/** Pozycje harmonogramu dotyczące jednego portalu, z jego własnymi godzinami. */
export function scheduleForPortal(slug: string, now: Date = new Date()): ScheduleItem[] {
  const out: ScheduleItem[] = [];
  const base = (key: string) => SCHEDULE.find((i) => i.key === key)!;
  if (slug === REAL_ESTATE) out.push(base("pipeline"));
  const describe = DESCRIBE_SCHEDULE[slug];
  if (describe) out.push({ ...base("sessions"), when: whenText(describe, now), spec: describe, portalSpecs: undefined });
  if (slug !== REAL_ESTATE) out.push({ ...base("collect"), when: whenText(COLLECT_SPEC, now) });
  out.push(base("import"), base("offers"), base("measure"));
  return out;
}
