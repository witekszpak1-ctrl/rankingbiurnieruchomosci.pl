/**
 * Harmonogram automatu: kiedy co się uruchamia, który mechanizm za to odpowiada, na których portalach i kiedy następny
 * raz. Przy zmianie harmonogramu zmień też tu:
 *  - serwer właściciela (Coolify, zadania cykliczne w czasie polskim):
 *      pipeline  co 2 godziny o :13 (nieruchomości: szukanie 3 miast, weryfikacja, paczki do opisu, publikacja)
 *      import    co pół godziny, o :17 i :47 (opisy z kolejki, kontakty i oceny nowych branż, cenniki i cechy nowych
 *                firm, publikacja)
 *      offers    codziennie 5:07 czasu polskiego (oferty i oceny nieruchomości; cenniki i cechy wszystkich portali co 30 dni)
 *      collect   co 2 godziny o :13, wszystkie pozostałe branże z packages/verticals, po 3 miasta (nowa branża włącza
 *                się sama). Dla właściciela pipeline i collect to jeden krok: szukanie nowych firm na wszystkich portalach.
 *      saldo     co godzinę o :05 (zapas zapytań LiteScrape i e-mail, gdy się kończy)
 *      geo       monitoring AI wyłączony decyzją właściciela (29.11)
 *  - chmura Claude (zaplanowane zadania): opisy firm dwoma zadaniami na przemian, o :05 i :35, wszystkie portale.
 * Godziny pokazujemy w czasie tajskim (właściciel mieszka w Tajlandii).
 */

/** Strefa, w której zapisane są zadania na serwerze. */
export const SERVER_TZ = "Europe/Warsaw";
/** Strefa, w której pokazujemy godziny. */
export const SCHEDULE_TZ = "Asia/Bangkok";
const MIN = 60_000;

export type ScheduleSpec =
  | { kind: "hourly"; minute: number }
  /** Co godzinę w kilku minutach (np. :05 i :35). */
  | { kind: "hourly_at"; minutes: number[] }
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
  /** Który mechanizm to wykonuje. */
  runsOn: "serwer" | "claude" | "wylaczone";
  /** Na których portalach działa. */
  portals: "wszystkie" | "nieruchomosci";
};

export const RUNS_ON_LABEL: Record<ScheduleItem["runsOn"], string> = { serwer: "Nasz serwer", claude: "Claude (chmura)", wylaczone: "Wyłączone" };
export const PORTALS_LABEL: Record<ScheduleItem["portals"], string> = { wszystkie: "wszystkie portale", nieruchomosci: "tylko nieruchomości" };

const PIPELINE_STAGES = ["search", "discover", "probe", "verify", "crawl_deep", "bundle"];

/** Szukanie nowych firm na wszystkich portalach: co 2 godziny o :13 czasu polskiego. */
export const SEARCH_SPEC: ScheduleSpec = { kind: "warsaw_daily", times: Array.from({ length: 12 }, (_, i): [number, number] => [i * 2, 13]) };

export const SCHEDULE: ScheduleItem[] = [
  { key: "search", label: "1. Szukanie nowych firm", what: "Szuka firm w Google, sprawdza ich strony i rejestry (KRS, VAT) i przygotowuje dane do opisu.", when: "co 2 godziny o :13", limit: "po 3 miasta na każdy portal", spec: SEARCH_SPEC, stages: [...PIPELINE_STAGES, "publish", "contacts"], runsOn: "serwer", portals: "wszystkie" },
  { key: "sessions", label: "2. Claude pisze opisy", what: "Claude (Sonnet) pisze opisy przygotowanych firm, najpierw tam, gdzie czeka ich najwięcej.", when: "co pół godziny, o :05 i :35", limit: "do 45 firm na turę", spec: { kind: "hourly_at", minutes: [5, 35] }, stages: ["claude_session"], runsOn: "claude", portals: "wszystkie" },
  { key: "import", label: "3. Publikacja na stronie", what: "Sprawdza i zapisuje napisane opisy, dobiera kontakty i oceny, czyta cenniki i cechy nowych firm, po czym wystawia je na portalach.", when: "co pół godziny, o :17 i :47", limit: "do 1500 zapytań LiteScrape na przebieg", spec: { kind: "hourly_at", minutes: [17, 47] }, stages: ["import"], runsOn: "serwer", portals: "wszystkie" },
  { key: "offers", label: "Dodatkowo: oferty, oceny i cenniki firm", what: "Biura nieruchomości: oferty, kontakty i oceny z Map Google. Wszystkie portale: ponowny odczyt cenników i cech firm raz na 30 dni.", when: "codziennie rano", limit: "400 ocen, 300 ofert, 300 kontaktów, po 400 cenników na portal", spec: { kind: "warsaw_daily", times: [[5, 7]] }, stages: ["offers"], runsOn: "serwer", portals: "wszystkie" },
  { key: "saldo", label: "Dodatkowo: zapas zapytań LiteScrape", what: "Sprawdza zapas zapytań (bez opłat) i wysyła e-mail, gdy się kończy.", when: "co godzinę o :05", spec: { kind: "hourly", minute: 5 }, stages: ["saldo"], runsOn: "serwer", portals: "wszystkie" },
  { key: "measure", label: "Monitoring AI", what: "Pytania do sztucznej inteligencji o firmy i portale.", when: "wyłączony (decyzja właściciela, 29.11)", spec: { kind: "manual" }, stages: ["geo-measure"], runsOn: "wylaczone", portals: "wszystkie" },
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
    case "hourly_at": {
      const hour = new Date(t);
      hour.setUTCMinutes(0, 0, 0);
      const minutes = [...spec.minutes].sort((a, b) => a - b);
      for (let i = 0; i < 2; i++) {
        for (const m of minutes) {
          const c = hour.getTime() + (i * 60 + m) * MIN;
          if (c > t) return new Date(c);
        }
      }
      return null;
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

/**
 * Opis terminu raz na dobę z aktualną godziną tajską (zadanie ma godzinę polską, więc latem i zimą wypada inaczej).
 * Dla pozostałych terminów zwraca opis z harmonogramu.
 */
export function whenLabel(item: Pick<ScheduleItem, "spec" | "when">, now: Date = new Date()): string {
  if (item.spec.kind !== "warsaw_daily" || item.spec.times.length !== 1) return item.when;
  const next = nextRun(item.spec, now);
  return next ? `codziennie o ${next.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: SCHEDULE_TZ })}` : item.when;
}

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

/** Pozycje harmonogramu dotyczące jednego portalu (oferty tylko przy okazji, szukanie takie samo wszędzie). */
export function scheduleForPortal(): ScheduleItem[] {
  const base = (key: string) => SCHEDULE.find((i) => i.key === key)!;
  return [base("search"), base("sessions"), base("import"), base("offers"), base("measure")];
}
