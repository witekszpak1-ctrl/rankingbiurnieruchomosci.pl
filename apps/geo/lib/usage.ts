/** Czyste funkcje zakładki "Zużycie i koszty" pomiaru AI. */

export const DATAFORSEO_LOW_USD = 3; // ten sam próg co w robocie (katalog_worker/balance.py)

export const PROVIDER_LABEL: Record<string, string> = { dataforseo: "DataForSEO", anthropic: "Claude (Anthropic)", litescrape: "LiteScrape" };

export type DailyRow = { day: string; provider: string; calls: number; failed: number; usd: number };
export type Totals = { calls: number; failed: number; usd: number; usd7: number };

/** Sumy jednego dostawcy; usd7 liczy dni od `since7` (RRRR-MM-DD) włącznie. */
export function providerTotals(rows: DailyRow[], provider: string, since7: string): Totals {
  const mine = rows.filter((r) => r.provider === provider);
  const sum = (list: DailyRow[], key: "calls" | "failed" | "usd") => list.reduce((s, r) => s + r[key], 0);
  return { calls: sum(mine, "calls"), failed: sum(mine, "failed"), usd: sum(mine, "usd"), usd7: sum(mine.filter((r) => r.day >= since7), "usd") };
}

/** Na ile dni starczy saldo przy tempie z ostatnich 7 dni; null, gdy nie było wydatków. */
export function runwayDays(balance: number, usd7: number): number | null {
  if (usd7 <= 0) return null;
  return Math.max(0, balance) / (usd7 / 7);
}

export type DayLine = {
  day: string;
  chatgpt: { calls: number; usd: number };
  claude: { calls: number; usd: number };
  liteAi: number;
  liteAll: number | null;
  failed: number;
};

/** Jeden wiersz na dzień (najnowsze na górze): pytania i koszt każdej usługi oraz wszystkie zapytania LiteScrape. */
export function dayLines(rows: DailyRow[], liteAll: { day: string; used: number }[]): DayLine[] {
  const days = [...new Set([...rows.map((r) => r.day), ...liteAll.map((r) => r.day)])].sort().reverse();
  return days.map((day) => {
    const of = (provider: string) => rows.find((r) => r.day === day && r.provider === provider);
    const chat = of("dataforseo");
    const claude = of("anthropic");
    const lite = of("litescrape");
    return {
      day,
      chatgpt: { calls: chat?.calls ?? 0, usd: chat?.usd ?? 0 },
      claude: { calls: claude?.calls ?? 0, usd: claude?.usd ?? 0 },
      liteAi: lite?.calls ?? 0,
      liteAll: liteAll.find((r) => r.day === day)?.used ?? null,
      failed: rows.filter((r) => r.day === day).reduce((s, r) => s + r.failed, 0),
    };
  });
}
