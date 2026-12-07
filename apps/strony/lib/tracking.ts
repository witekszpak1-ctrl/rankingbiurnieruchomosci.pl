/**
 * Kody śledzące na stronie klienta (panel: Integracje i piksele). Klient wkleja identyfikator albo cały kod
 * z Google, Meta czy TikToka, a my wyciągamy z niego sam identyfikator i wstawiamy oficjalny kod sami.
 * Nigdy nie wklejamy na stronę dowolnego HTML ani skryptów od użytkownika.
 *
 * Statystyki i reklamy ładują się dopiero po zgodzie odwiedzającego (baner cookies, components/site/Consent.tsx).
 * Weryfikacja Google Search Console i Bing to tylko znaczniki meta, działają od razu.
 */

export type Tracking = {
  ga4?: string;
  gtm?: string;
  gads?: string;
  meta?: string;
  tiktok?: string;
  gsc?: string;
  bing?: string;
  updatedAt?: number;
};

export type TrackerId = Exclude<keyof Tracking, "updatedAt">;
export type TrackerGroup = "statystyki" | "reklamy" | "weryfikacja";

export type TrackerDef = {
  id: TrackerId;
  label: string;
  group: TrackerGroup;
  placeholder: string;
  where: string;
  href: string;
  /** Wyciąga identyfikator z tego, co wkleił klient (sam identyfikator albo cały kod), albo zwraca null. */
  parse: (raw: string) => string | null;
};

const first = (raw: string, re: RegExp) => raw.match(re)?.[0] ?? null;
/** Wartość content="..." ze znacznika meta o danej nazwie albo sam token. */
function metaContent(raw: string, name: string, token: RegExp): string | null {
  const v = raw.trim();
  if (v.includes("<") || v.includes("content")) {
    const tag = v.match(new RegExp(`<meta[^>]*name=["']${name.replace(".", "\\.")}["'][^>]*>`, "i"))?.[0] ?? v;
    const c = tag.match(/content=["']([^"']+)["']/i)?.[1];
    return c && token.test(c) ? c : null;
  }
  return token.test(v) ? v : null;
}

export const TRACKERS: TrackerDef[] = [
  {
    id: "ga4",
    label: "Google Analytics 4",
    group: "statystyki",
    placeholder: "G-XXXXXXXXXX",
    where: "Analytics: Administracja, Strumienie danych, identyfikator pomiaru",
    href: "https://analytics.google.com/",
    parse: (raw) => first(raw.toUpperCase(), /\bG-[A-Z0-9]{4,15}\b/),
  },
  {
    id: "gtm",
    label: "Google Tag Manager",
    group: "statystyki",
    placeholder: "GTM-XXXXXXX",
    where: "Tag Manager: identyfikator kontenera w prawym górnym rogu",
    href: "https://tagmanager.google.com/",
    parse: (raw) => first(raw.toUpperCase(), /\bGTM-[A-Z0-9]{4,10}\b/),
  },
  {
    id: "gads",
    label: "Google Ads (konwersje)",
    group: "reklamy",
    placeholder: "AW-123456789",
    where: "Google Ads: Cele, Konwersje, tag Google (identyfikator AW-)",
    href: "https://ads.google.com/",
    parse: (raw) => first(raw.toUpperCase(), /\bAW-\d{6,12}\b/),
  },
  {
    id: "meta",
    label: "Piksel Meta (Facebook, Instagram)",
    group: "reklamy",
    placeholder: "np. 123456789012345",
    where: "Menedżer zdarzeń Meta: Źródła danych, identyfikator zbioru danych",
    href: "https://business.facebook.com/events_manager2/",
    parse: (raw) => {
      const init = raw.match(/fbq\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/)?.[1];
      return init ?? first(raw.trim(), /^\d{10,20}$/);
    },
  },
  {
    id: "tiktok",
    label: "Piksel TikTok",
    group: "reklamy",
    placeholder: "np. C4ABCDEFGHIJ1234567K",
    where: "TikTok Ads Manager: Zasoby, Zdarzenia, identyfikator piksela",
    href: "https://ads.tiktok.com/",
    parse: (raw) => {
      const load = raw.match(/ttq\.load\(\s*['"]([A-Z0-9]{15,25})['"]/)?.[1];
      return load ?? first(raw.trim().toUpperCase(), /^[A-Z0-9]{15,25}$/);
    },
  },
  {
    id: "gsc",
    label: "Google Search Console",
    group: "weryfikacja",
    placeholder: 'kod z metody "Tag HTML" albo cały znacznik <meta>',
    where: "Search Console: dodaj usługę, Prefiks URL, metoda Tag HTML",
    href: "https://search.google.com/search-console",
    parse: (raw) => metaContent(raw, "google-site-verification", /^[A-Za-z0-9_-]{20,100}$/),
  },
  {
    id: "bing",
    label: "Bing Webmaster Tools",
    group: "weryfikacja",
    placeholder: "kod z metody Meta tag albo cały znacznik <meta>",
    where: "Bing Webmaster: dodaj witrynę, weryfikacja przez znacznik meta (Bing zasila też wyszukiwanie w ChatGPT i Copilot)",
    href: "https://www.bing.com/webmasters",
    parse: (raw) => metaContent(raw, "msvalidate.01", /^[A-Fa-f0-9]{32}$/)?.toUpperCase() ?? null,
  },
];

export const GROUP_LABEL: Record<TrackerGroup, string> = {
  statystyki: "Statystyki",
  reklamy: "Reklamy i piksele",
  weryfikacja: "Weryfikacja w wyszukiwarkach",
};

/**
 * Odczyt formularza z panelu: puste pole usuwa kod. Pole w złym formacie zostawia poprzednią wartość i trafia do bad,
 * a pozostałe kody zapisują się normalnie (klient nie traci tego, co już wkleił).
 */
export function parseTracking(get: (id: TrackerId) => string, prev?: Tracking | null): { value: Tracking; bad: TrackerId[] } {
  const out: Tracking = {};
  const bad: TrackerId[] = [];
  for (const t of TRACKERS) {
    const raw = get(t.id).slice(0, 2000).trim();
    if (!raw) continue;
    const v = t.parse(raw);
    if (v) out[t.id] = v;
    else {
      bad.push(t.id);
      if (prev?.[t.id]) out[t.id] = prev[t.id];
    }
  }
  out.updatedAt = Date.now();
  return { value: out, bad };
}

/** Czy strona potrzebuje banera zgody (są kody statystyk albo reklam). */
export function needsConsent(t: Tracking | null | undefined): boolean {
  return Boolean(t && (t.ga4 || t.gtm || t.gads || t.meta || t.tiktok));
}

/** Tylko kody, które idą do przeglądarki (bez weryfikacji i daty). */
export function consentIds(t: Tracking): Pick<Tracking, "ga4" | "gtm" | "gads" | "meta" | "tiktok"> {
  return { ga4: t.ga4, gtm: t.gtm, gads: t.gads, meta: t.meta, tiktok: t.tiktok };
}
