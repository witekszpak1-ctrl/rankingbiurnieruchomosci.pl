/** Wynik darmowej analizy strony: pomiary Google PageSpeed, fakty odczytane z kodu strony i gotowe wnioski po polsku. */

export type SpeedResult = {
  strategy: "mobile" | "desktop";
  performance: number | null; // 0-100, wynik Google PageSpeed
  seo: number | null;
  /** SEO bez audytu blokady indeksowania (podgląd ma noindex, po publikacji go nie ma). */
  seoPub?: number | null;
  accessibility: number | null;
  bestPractices: number | null;
  lcpMs: number | null; // największy element widoczny po tylu milisekundach
  cls: number | null; // przesunięcia układu
  tbtMs: number | null; // blokowanie strony przez skrypty
  screenshot: string | null; // zrzut ekranu z pomiaru (data:image/...)
  fcpMs?: number | null; // pierwsza treść widoczna po tylu milisekundach
  /** Co najbardziej spowalnia stronę według Google (najwyżej 6, od największej oszczędności). */
  opportunities?: SpeedTip[];
};

export type SpeedTip = { id: string; title: string; savingsMs: number | null; savingsBytes: number | null };

export type Heading = { level: 1 | 2 | 3; text: string };

export type PageFacts = {
  url: string;
  finalUrl: string;
  https: boolean;
  status: number;
  ms: number; // czas pobrania kodu strony
  bytes: number;
  title: string;
  description: string;
  lang: string;
  h1: string[];
  h2: string[];
  viewport: boolean;
  canonical: string;
  ogImage: string;
  themeColor: string;
  logo: string; // adres pliku logo (najlepszy kandydat) albo ""
  phones: string[];
  emails: string[];
  whatsapp: string[];
  socials: string[];
  forms: number;
  images: number;
  imagesNoAlt: number;
  photos: string[]; // większe zdjęcia ze strony (adresy)
  jsonLd: string[]; // typy danych strukturalnych schema.org
  generator: string; // np. WordPress, Wix
  colors: string[]; // najczęstsze wyraziste kolory ze strony i jej CSS
  text: string; // czysty tekst strony (przycięty)
  words: number;
  /** "skraper": stronę pobrał LiteScrape, bo blokowała zwykłe pobieranie albo pokazywała tekst dopiero w przeglądarce. */
  via?: "skraper";
  // Pola dodane później (starsze raporty ich nie mają):
  outline?: Heading[]; // nagłówki H1-H3 w kolejności na stronie (najwyżej 40)
  emptyHeadings?: number; // nagłówki bez tekstu
  noindex?: boolean; // meta robots z zakazem pokazywania w Google
  favicon?: boolean; // ikona karty przeglądarki
  ogTitle?: string; // tytuł do podglądu linku w Facebooku i komunikatorach
  internalLinks?: number; // ile różnych linków prowadzi do innych podstron tej domeny
  age?: AgeFacts; // ślady wieku strony (rok w stopce, stare technologie)
};

/** Ślady wieku strony z jej kodu: najnowszy rok przy © w stopce, wersja jQuery i przestarzałe technologie. */
export type AgeFacts = {
  copyrightYear: number | null;
  jquery: string;
  oldTech: string[];
  /** Gotowy szablon z programu do ofert (np. Asari), taki sam jak u wielu biur. */
  template?: string;
  /** Resztki sklepu (koszyk, zamówienie) na stronie, która nie jest sklepem. */
  shopLeftovers?: boolean;
};

/** Ocena strony jednym słowem: porządna, do odświeżenia albo stara (do wymiany), z powodami. */
export type SiteVerdict = { level: "porzadna" | "do-odswiezenia" | "stara"; points: number; reasons: string[] };

export type SubPage = { url: string; title: string; text: string; description?: string; h1?: string[] };

/** Linki wewnętrzne, które sprawdziliśmy (strona główna), i te, które nie działają. */
export type LinkCheck = { checked: number; broken: { url: string; status: number; text: string }[] };

export type AiReadiness = {
  robotsTxt: boolean;
  blockedBots: string[]; // roboty AI zablokowane w robots.txt
  sitemap: boolean;
  llmsTxt: boolean;
};

/** Obecność w Google ze skraperów (LiteScrape albo Serper). Brak pola = skrapery wyłączone albo bez klucza. */
export type GooglePresence = {
  index: { indexed: boolean; pages: number } | null; // zapytanie site:domena
  maps: { found: boolean; name: string; rating: number | null; reviews: number | null; address: string; url: string } | null; // null = nie sprawdzano
};

export type FindingArea = "szybkosc" | "telefon" | "kontakt" | "google" | "ai" | "tresc";
export type FindingLevel = "ok" | "uwaga" | "zle";
export type Finding = { area: FindingArea; level: FindingLevel; title: string; text: string };

export type Report = {
  domain: string;
  checkedAt: number;
  page: PageFacts | null;
  pageError: string | null;
  subpages: SubPage[];
  speed: { mobile: SpeedResult | null; desktop: SpeedResult | null; error: string | null };
  ai: AiReadiness;
  google?: GooglePresence;
  links?: LinkCheck;
  /** Ocena wyglądu 1-5 przez AI ze zrzutów (lib/analiza/wyglad-ai.ts). */
  design?: { score: 1 | 2 | 3 | 4 | 5; reasons: string[]; checkedAt: number } | null;
  httpsRedirect?: boolean | null; // czy adres http:// przenosi na https:// (null = nie udało się sprawdzić)
  findings: Finding[];
};
