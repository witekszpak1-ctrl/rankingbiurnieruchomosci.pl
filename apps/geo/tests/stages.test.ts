import { describe, expect, it } from "vitest";

import { isKnownStage, plural, resultSentence, stageHint, stageLabel, STAGES } from "@/lib/stages";
import { buildAutomatAlerts, buildScheduleRows, buildTimeline, nowSentence, runSentence, type AutomatInput, type StatusRun } from "@/lib/automat-status";
import { formatWhen, nextRun, scheduleForPortal } from "@/lib/schedule";

const NOW = new Date("2026-11-28T12:00:00Z"); // 13:00 w Warszawie (czas zimowy)
const ago = (h: number) => new Date(NOW.getTime() - h * 3_600_000);

const run = (over: Partial<StatusRun>): StatusRun => ({ id: "r" + Math.random(), stage: "search", vertical: null, status: "ok", startedAt: ago(1), finishedAt: ago(1), counts: {}, error: null, ...over });

function input(over: Partial<AutomatInput> = {}): AutomatInput {
  return {
    now: NOW, scope: null, running: [], lastPerStage: [run({ stage: "search" }), run({ stage: "claude_session", startedAt: ago(5) })], recent: [], failed24h: [],
    queue: { describePending: 0, describeClaimed: 0, describedTotal: 10, described24h: 3, lastDescribedAt: ago(2), lastImportedAt: ago(1) },
    domainsToProbe: 0, domainsToVerify: 0, lastMeasuredAt: ago(48), ...over,
  };
}

describe("etykiety etapów", () => {
  it("mapuje wszystkie nazwy etapów z robota i workflowów", () => {
    const expected: Record<string, string> = {
      discover: "Szukanie firm w Google", "discover-queue": "Szukanie firm w Google", search: "Szukanie firm w Google",
      probe: "Sprawdzanie, czy strona to firma", verify: "Weryfikacja w rejestrach (KRS, VAT)", reverify: "Ponowna weryfikacja",
      crawl_deep: "Pobieranie podstron firmy", bundle: "Przygotowanie danych do opisu", describe: "Pisanie opisów (Claude)", session: "Pisanie opisów (Claude)",
      claude_session: "Pisanie opisów (Claude)", import: "Zapis opisów w bazie", publish: "Publikacja na stronie", publish_ready: "Publikacja na stronie",
      contacts: "Zbieranie kontaktów", google_reviews: "Oceny z Map Google", offers: "Oferty ze stron firm", "geo-measure": "Pomiar widoczności w AI", cities: "Kolejka miast",
    };
    for (const [k, v] of Object.entries(expected)) expect(stageLabel(k), k).toBe(v);
  });
  it("nieznany etap wraca pod surową nazwą, brak = kreska", () => {
    expect(stageLabel("cos_nowego")).toBe("cos_nowego");
    expect(isKnownStage("cos_nowego")).toBe(false);
    expect(stageHint("cos_nowego")).toBe("");
    expect(stageLabel(null)).toBe("-");
  });
  it("każdy znany etap ma wyjaśnienie bez długich myślników", () => {
    for (const [k, v] of Object.entries(STAGES)) {
      expect(v.hint.length, k).toBeGreaterThan(10);
      expect(v.label + v.hint).not.toMatch(/[–—]/);
    }
  });
  it("odmienia liczebniki", () => {
    expect(plural(1, "strona", "strony", "stron")).toBe("strona");
    expect(plural(3, "strona", "strony", "stron")).toBe("strony");
    expect(plural(12, "strona", "strony", "stron")).toBe("stron");
    expect(plural(44, "strona", "strony", "stron")).toBe("strony");
    expect(plural(0, "strona", "strony", "stron")).toBe("stron");
  });
});

describe("zdania wyniku", () => {
  it("szukanie z licznikami", () => {
    expect(resultSentence("search", { new_domains: 44, queries: 15 })).toBe("znaleziono 44 nowe strony, wykonano 15 wyszukiwań");
    expect(resultSentence("discover-queue", { new_domains: 1, city: "Wrocław" })).toBe("znaleziono 1 nową stronę (Wrocław)");
  });
  it("sprawdzanie i weryfikacja", () => {
    expect(resultSentence("probe", { official: 7, directory: 3 })).toBe("sprawdzono 10 stron, w tym 7 to stron biur");
    expect(resultSentence("verify", { verified: 5, rejected: 2, needs_review: 1 })).toBe("potwierdzono 5 firm, odrzucono 2, do przeglądu 1");
  });
  it("sesja Claude", () => {
    expect(resultSentence("claude_session", { described: 12, cities_searched: 2, city_list: "Kraków, Łódź", new_domains: 30 })).toBe("napisano 12 opisów, przeszukano 2 miasta (Kraków, Łódź), nowych stron: 30");
  });
  it("nieznane liczniki: skrót z surowymi kluczami albo pusto", () => {
    expect(resultSentence("bundle", { bundled: 4, skipped: 1 })).toBe("bundled: 4, skipped: 1");
    expect(resultSentence("bundle", {})).toBe("");
    expect(resultSentence("verify", { bad_name: 107, mf_requests: 0 })).toBe("nazwy firm do poprawy: 107");
    expect(resultSentence("bundle", { describe: 9, describe_new: 9 })).toBe("przygotowano do opisu 9 nowych firm");
    expect(resultSentence("crawl_deep", { pages: 27, domains: 9 })).toBe("pobrano 27 podstron z 9 stron firm");
    expect(resultSentence("import", { waiting: 201, claude_sessions: 0 })).toBe("nie było nowych opisów do zapisania, na napisanie czeka 201");
    expect(resultSentence("contacts", { domains: 3, with_logo: 3 })).toBe("sprawdzono kontakty na 3 stronach, z logo: 3");
    expect(resultSentence("offers", { domains: 300, offers_new: 310 })).toBe("nowych ofert: 310, sprawdzono 300 stron");
    expect(resultSentence("search", null)).toBe("");
  });
});

describe("harmonogram", () => {
  it("godzinowe zadania: najbliższe :17 i :47", () => {
    expect(nextRun({ kind: "hourly", minute: 17 }, NOW)?.toISOString()).toBe("2026-11-28T12:17:00.000Z");
    expect(nextRun({ kind: "hourly", minute: 47 }, new Date("2026-11-28T12:50:00Z"))?.toISOString()).toBe("2026-11-28T13:47:00.000Z");
  });
  it("sesje Claude w czasie polskim (zima UTC+1, lato UTC+2)", () => {
    const spec = { kind: "warsaw_daily" as const, times: [[6, 41], [13, 41], [20, 41]] as [number, number][] };
    expect(nextRun(spec, NOW)?.toISOString()).toBe("2026-11-28T12:41:00.000Z"); // 13:41 czasu polskiego
    expect(nextRun(spec, new Date("2026-11-28T20:00:00Z"))?.toISOString()).toBe("2026-11-29T05:41:00.000Z");
    expect(nextRun(spec, new Date("2026-07-10T05:00:00Z"))?.toISOString()).toBe("2026-07-10T11:41:00.000Z");
  });
  it("godziny UTC: najbliższy termin i przejście przez północ", () => {
    const spec = { kind: "utc_hours" as const, minute: 17, hours: [2, 6, 10, 14, 18, 22] };
    expect(nextRun(spec, NOW)?.toISOString()).toBe("2026-11-28T14:17:00.000Z");
    expect(nextRun(spec, new Date("2026-11-28T14:17:00Z"))?.toISOString()).toBe("2026-11-28T18:17:00.000Z");
    expect(nextRun(spec, new Date("2026-11-28T22:30:00Z"))?.toISOString()).toBe("2026-11-29T02:17:00.000Z");
    expect(nextRun(spec, new Date("2026-12-31T23:00:00Z"))?.toISOString()).toBe("2027-01-01T02:17:00.000Z");
    expect(nextRun({ kind: "utc_hours", minute: 47, hours: [23, 1] }, new Date("2026-11-28T23:50:00Z"))?.toISOString()).toBe("2026-11-29T01:47:00.000Z");
  });
  it("co godzinę w dwóch minutach: najbliższy termin i przejście przez godzinę", () => {
    const spec = { kind: "hourly_at" as const, minutes: [35, 5] };
    expect(nextRun(spec, NOW)?.toISOString()).toBe("2026-11-28T12:05:00.000Z");
    expect(nextRun(spec, new Date("2026-11-28T12:05:00Z"))?.toISOString()).toBe("2026-11-28T12:35:00.000Z");
    expect(nextRun(spec, new Date("2026-11-28T23:40:00Z"))?.toISOString()).toBe("2026-11-29T00:05:00.000Z");
  });
  it("harmonogram portalu: szukanie co 2 godziny wszędzie, opisy co pół godziny", () => {
    const items = scheduleForPortal();
    expect(items.map((i) => i.key)).toEqual(["search", "sessions", "import", "offers", "measure"]);
    expect(items[0].when).toBe("co 2 godziny o :13");
    expect(items[1].when).toBe("co pół godziny, o :05 i :35");
    expect(nextRun(items[0].spec, NOW)?.toISOString()).toBe("2026-11-28T13:13:00.000Z"); // 14:13 w Warszawie
    const rows = buildScheduleRows(input({ scope: "remonty" }));
    expect(rows.find((r) => r.key === "sessions")!.next?.toISOString()).toBe("2026-11-28T12:05:00.000Z");
  });
  it("tygodniowy pomiar w poniedziałek 3:41 UTC i dzienne oferty 5:07 UTC", () => {
    expect(nextRun({ kind: "utc_weekly", weekday: 1, hour: 3, minute: 41 }, NOW)?.toISOString()).toBe("2026-11-30T03:41:00.000Z");
    expect(nextRun({ kind: "utc_daily", hour: 5, minute: 7 }, NOW)?.toISOString()).toBe("2026-11-29T05:07:00.000Z");
    expect(nextRun({ kind: "manual" }, NOW)).toBeNull();
  });
  it("formatuje termin po ludzku", () => {
    expect(formatWhen(new Date("2026-11-28T12:17:00Z"), NOW)).toBe("dziś 19:17");
    expect(formatWhen(new Date("2026-11-29T05:41:00Z"), NOW)).toBe("jutro 12:41");
    expect(formatWhen(new Date("2026-11-27T10:40:00Z"), NOW)).toBe("wczoraj 17:40");
    expect(formatWhen(null, NOW)).toBe("brak");
  });
  it("wiersze harmonogramu z ostatnim i następnym", () => {
    const rows = buildScheduleRows(input());
    const sessions = rows.find((r) => r.key === "sessions")!;
    expect(sessions.next?.toISOString()).toBe("2026-11-28T12:05:00.000Z");
    expect(sessions.nextText).toBe("dziś 19:05");
    expect(sessions.last).toEqual(ago(5));
    expect(rows.find((r) => r.key === "search")!.nextText).toBe("dziś 20:13");
    expect(rows.find((r) => r.key === "offers")!.when).toBe("codziennie o 11:07");
    expect(buildScheduleRows(input({ now: new Date("2026-07-10T12:00:00Z") })).find((r) => r.key === "offers")!.when).toBe("codziennie o 10:07");
    expect(rows.find((r) => r.key === "measure")!.last).toEqual(ago(48));
  });
});

describe("zdania stanu i alerty", () => {
  it("zdanie o przebiegu", () => {
    expect(runSentence(run({ stage: "search", counts: { new_domains: 44, queries: 3 } }), NOW)).toBe("Szukanie firm w Google: znaleziono 44 nowe strony, wykonano 3 wyszukiwania");
    expect(runSentence(run({ stage: "verify", status: "failed", error: "KRS 503" }), NOW)).toBe("Weryfikacja w rejestrach (KRS, VAT): zakończone błędem (KRS 503)");
    expect(runSentence(run({ stage: "bundle" }), NOW)).toBe("Przygotowanie danych do opisu: zakończone");
    expect(runSentence(run({ stage: "probe", status: "running", startedAt: ago(1) }), NOW)).toContain("trwa od dziś 18:00");
  });
  it("zdrowy stan: brak alertów", () => {
    expect(buildAutomatAlerts(input())).toEqual([]);
  });
  it("opisy nie powstają przy niepustej kolejce", () => {
    const a = buildAutomatAlerts(input({ queue: { describePending: 5, describeClaimed: 0, describedTotal: 0, described24h: 0, lastDescribedAt: ago(30), lastImportedAt: null } }));
    expect(a.find((x) => x.key === "describe-stuck")?.text).toBe("Opisy nie powstają od 30 godz., a czeka 5 firm. Sesja Claude się nie uruchamia albo nie ma dostępu do kolejki.");
  });
  it("pusta kolejka nie daje alertu o opisach", () => {
    expect(buildAutomatAlerts(input({ queue: { describePending: 0, describeClaimed: 0, describedTotal: 0, described24h: 0, lastDescribedAt: null, lastImportedAt: null } }))).toEqual([]);
  });
  it("brak sesji Claude i bezczynny robot", () => {
    const a = buildAutomatAlerts(input({ lastPerStage: [run({ stage: "search", startedAt: ago(9) }), run({ stage: "claude_session", startedAt: ago(20) })] }));
    expect(a.map((x) => x.key)).toEqual(["no-session", "robot-idle"]);
    expect(a[1].text).toContain("nie działał od 9 godz.");
  });
  it("branża inna niż nieruchomości nie dostaje alertów o sesji i godzinowym robocie", () => {
    expect(buildAutomatAlerts(input({ scope: "rachunkowe", lastPerStage: [] }))).toEqual([]);
  });
  it("błąd przebiegu i zawieszony przebieg", () => {
    const a = buildAutomatAlerts(input({ failed24h: [{ stage: "verify", count: 2 }], running: [run({ id: "x", stage: "probe", status: "running", startedAt: ago(5) })] }));
    expect(a.map((x) => x.key)).toEqual(["failed", "running-long-x"]);
    expect(a[0].text).toContain("Weryfikacja w rejestrach (KRS, VAT) (2)");
  });
  it("oś czasu: tylko ostatnia doba, od najnowszych, z nazwą branży przy całości", () => {
    const t = buildTimeline(input({ verticalNames: { nieruchomosci: "Biura nieruchomości" }, recent: [
      run({ stage: "search", startedAt: ago(3), counts: { new_domains: 2 } }),
      run({ stage: "probe", startedAt: ago(30) }),
      run({ stage: "verify", vertical: "rachunkowe", status: "failed", startedAt: ago(1) }),
    ] }));
    expect(t[0].text).toContain("(rachunkowe)");
    expect(t.map((x) => x.tone)).toEqual(["bad", "good", "good"]);
    expect(t.some((x) => x.text.includes("Sprawdzanie"))).toBe(false);
    expect(t.some((x) => x.text.includes("Napisane opisy w ostatniej dobie: 3"))).toBe(true);
  });
  it("zdanie o tym, co trwa", () => {
    expect(nowSentence(input())).toContain("nic nie jest uruchomione");
    expect(nowSentence(input({ running: [run({ stage: "probe", status: "running", startedAt: ago(1) })] }))).toBe("Sprawdzanie, czy strona to firma (od 1 godz.)");
  });
});

describe("przebieg zatrzymany po limicie czasu", () => {
  it("nie jest błędem ani zawieszeniem", async () => {
    const { runSentence, stoppedByTimeLimit } = await import("../lib/automat-status");
    const run = { id: "1", stage: "search", vertical: "oze", status: "failed", startedAt: new Date("2026-11-29T01:00:00Z"), finishedAt: new Date("2026-11-29T02:40:00Z"), counts: { time_limit: 1 }, error: "zatrzymany po limicie czasu" };
    expect(stoppedByTimeLimit(run)).toBe(true);
    expect(runSentence(run, new Date("2026-11-29T03:00:00Z"))).toContain("zatrzymane po limicie czasu");
    expect(stoppedByTimeLimit({ ...run, counts: {} })).toBe(false);
  });
});
