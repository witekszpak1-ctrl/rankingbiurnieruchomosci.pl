/**
 * Nasze strony spoza rankingów: badanie fraz i tematy na bloga, bez pomiaru AI. Slugi muszą się zgadzać z
 * db/geo/0017 i z OWN_SITES robota (seo_keywords.py).
 */
export type KeywordSite = { name: string; domain: string; market: string };

const PRIME_DOMAIN = "www.samuiprimeestates.com";
const WITEK_DOMAIN = "www.witekwtajlandii.pl";
const MAGNOLIA_DOMAIN = "magnoliakohsamui.com";

export const KEYWORD_SITES: Record<string, KeywordSite> = {
  witek: { name: "Witek w Tajlandii", domain: WITEK_DOMAIN, market: "w Polsce" },
  magnolia: { name: "Magnolia", domain: MAGNOLIA_DOMAIN, market: "w Polsce" },
  "prime-us": { name: "Samui Prime: USA", domain: PRIME_DOMAIN, market: "w USA po angielsku" },
  "prime-th": { name: "Samui Prime: Tajlandia", domain: PRIME_DOMAIN, market: "w Tajlandii po angielsku" },
};

/**
 * sources: z których badań biorą się frazy (Samui Prime: USA i Tajlandia razem). fromFile: tematy leżą w pliku
 * (lib/dane/pytania-flyilo.json), nie w bazie. row: osobny rząd w wyborze strony.
 */
export type TopicSite = { name: string; domain: string; sources: string[]; hasBlog: boolean; english: boolean; fromFile?: boolean; row?: string };

export const TOPIC_SITES: Record<string, TopicSite> = {
  witek: { name: "Witek w Tajlandii", domain: WITEK_DOMAIN, sources: ["witek"], hasBlog: true, english: false },
  magnolia: { name: "Magnolia", domain: MAGNOLIA_DOMAIN, sources: ["magnolia"], hasBlog: false, english: false },
  prime: { name: "Samui Prime", domain: PRIME_DOMAIN, sources: ["prime-us", "prime-th"], hasBlog: true, english: true },
  flyilo: { name: "flyilo", domain: "flyilo.com", sources: [], hasBlog: true, english: false, fromFile: true, row: "Programy na zamówienie" },
};

/** Czy istniejący adres to wpis na blogu, czy zwykła podstrona. */
export const isBlogPath = (path: string) => /^(\/pl)?\/(blog|raporty)(\/|$)/.test(path);
