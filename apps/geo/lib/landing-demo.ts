import { fillDays } from "./admin-stats";
import { LIVE_DAYS, type LandingLive } from "./landing";
import type { LandingData } from "./landing-repo";

/**
 * Dane PRZYKŁADOWE strony głównej, wyłącznie do podglądu wyglądu na komputerze bez połączenia z bazą (`next dev`).
 * Strona pokazuje je z wyraźnym paskiem "liczby przykładowe". Na produkcji (NODE_ENV=production) nigdy nie są używane.
 */
export function demoLanding(today = new Date().toISOString().slice(0, 10)): LandingData {
  // Deterministyczny, łagodnie rosnący przebieg (bez losowości, żeby podgląd się nie zmieniał).
  const rows = Array.from({ length: LIVE_DAYS }, (_, i) => {
    const day = new Date(Date.parse(`${today}T00:00:00Z`) - (LIVE_DAYS - 1 - i) * 86400000).toISOString().slice(0, 10);
    const base = 120 + i * 6;
    const wave = Math.round(28 * Math.sin(i / 2.3) + 14 * Math.cos(i / 1.1));
    return { day, count: Math.max(40, base + wave) };
  });
  const daily = fillDays(rows, today, LIVE_DAYS);
  const engines = [
    { platform: "chatgpt", answers: 1240, withFirm: 868 },
    { platform: "gemini", answers: 1190, withFirm: 702 },
    { platform: "google_ai_mode", answers: 1105, withFirm: 785 },
    { platform: "claude", answers: 980, withFirm: 421 },
    { platform: "google_ai_overview", answers: 870, withFirm: 383 },
    { platform: "bing_ai_mode", answers: 640, withFirm: 333 },
  ];
  const live: LandingLive = {
    days: LIVE_DAYS,
    total: engines.reduce((s, e) => s + e.answers, 0),
    daily,
    engines,
    sources: [
      { domain: "przyklad-katalog.pl", answers: 1830 },
      { domain: "przyklad-ranking.pl", answers: 1410 },
      { domain: "google.com/maps", answers: 1180 },
      { domain: "przyklad-portal.pl", answers: 760 },
      { domain: "facebook.com", answers: 520 },
      { domain: "przyklad-blog.pl", answers: 310 },
    ],
  };
  return {
    demo: true,
    stats: { answers: 48210, cities: 64, companies: 1937, platforms: 6 },
    example: {
      city: "Przykładowo",
      measuredAt: `${today}T08:00:00.000Z`,
      sample: 54,
      top: [
        { brandId: null, domain: null, name: "Biuro A", answers: 31, share: 31 / 54 },
        { brandId: null, domain: null, name: "Biuro B", answers: 22, share: 22 / 54 },
        { brandId: null, domain: null, name: "Biuro C", answers: 14, share: 14 / 54 },
      ],
      firm: { name: "Biuro A", score: 68, sample: 54 },
    },
    live,
  };
}
