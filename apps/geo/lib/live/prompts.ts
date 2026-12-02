import { cacheKey, type Platform } from "../measure";

/**
 * Branże i pytania analizy na żywo. Szablony i słowa kluczowe są kopią pakietów branż
 * (packages/verticals/<branża>/vertical.yaml: geo_prompts i keywords), a miejscowniki kopią LOCATIVE z robota
 * (apps/worker/katalog_worker/geo_measure.py). Dzięki temu pytania są co do znaku takie same jak w bibliotece,
 * a odpowiedzi trafiają do tych samych kluczy pamięci podręcznej. Zgodność pilnuje test tests/live-prompts.test.ts.
 */

export type Template = { intent: "recommendation" | "price" | "comparison"; withLoc: string; without: string };

export type Industry = {
  slug: string;
  name: string;
  /** Do zdań w raporcie: "na pytania o {topic} w mieście X". */
  topic: string;
  keywords: string[];
  templates: Template[];
};

export const INDUSTRIES: Industry[] = [
  {
    slug: "nieruchomosci",
    name: "Biura nieruchomości",
    topic: "biura nieruchomości",
    keywords: ["nieruchomo", "pośredni", "posredni"],
    templates: [
      { intent: "recommendation", withLoc: "jakie biuro nieruchomości polecacie {loc}", without: "polecane biuro nieruchomości {city}" },
      { intent: "recommendation", withLoc: "najlepsze biuro nieruchomości {city}", without: "najlepsze biuro nieruchomości {city}" },
      { intent: "price", withLoc: "ile kosztuje pośrednik nieruchomości {loc}", without: "prowizja pośrednika nieruchomości {city}" },
      { intent: "comparison", withLoc: "które biuro nieruchomości {loc} ma najlepsze opinie", without: "biuro nieruchomości {city} opinie" },
    ],
  },
  {
    slug: "rachunkowe",
    name: "Biura rachunkowe",
    topic: "biura rachunkowe",
    keywords: ["rachunkow", "księgow", "ksiegow", "kadry", "płace"],
    templates: [
      { intent: "recommendation", withLoc: "jakie biuro rachunkowe polecacie {loc}", without: "polecane biuro rachunkowe {city}" },
      { intent: "recommendation", withLoc: "najlepsze biuro rachunkowe {city}", without: "najlepsze biuro rachunkowe {city}" },
      { intent: "price", withLoc: "ile kosztuje obsługa księgowa firmy {loc}", without: "cennik biura rachunkowego {city}" },
      { intent: "comparison", withLoc: "które biuro rachunkowe {loc} ma najlepsze opinie", without: "biuro rachunkowe {city} opinie" },
    ],
  },
  {
    slug: "budowlane",
    name: "Firmy budowlane (budowa domów)",
    topic: "firmy budowlane",
    keywords: ["budowa domów", "budowa domu", "domów jednorodzinnych", "stan surowy", "pod klucz", "roboty budowlane", "generalny wykonawca"],
    templates: [
      { intent: "recommendation", withLoc: "jaką firmę budowlaną polecacie {loc}", without: "polecana firma budowlana {city}" },
      { intent: "recommendation", withLoc: "najlepsza firma budująca domy pod klucz {city}", without: "najlepsza firma budująca domy pod klucz {city}" },
      { intent: "price", withLoc: "ile kosztuje budowa domu pod klucz {loc}", without: "cena budowy domu pod klucz {city}" },
      { intent: "comparison", withLoc: "która firma budowlana {loc} ma najlepsze opinie", without: "firma budowlana {city} opinie" },
    ],
  },
  {
    slug: "oze",
    name: "Fotowoltaika, pompy ciepła i klimatyzacja",
    topic: "firmy od fotowoltaiki i pomp ciepła",
    keywords: ["fotowolt", "pompy ciepła", "pompa ciepła", "pomp ciepła", "klimatyzac", "magazyn energii", "panele słoneczne"],
    templates: [
      { intent: "recommendation", withLoc: "jakiego instalatora fotowoltaiki polecacie {loc}", without: "polecany instalator fotowoltaiki {city}" },
      { intent: "recommendation", withLoc: "najlepsza firma instalująca pompy ciepła {city}", without: "najlepsza firma instalująca pompy ciepła {city}" },
      { intent: "price", withLoc: "ile kosztuje instalacja fotowoltaiki {loc}", without: "cena instalacji fotowoltaiki {city}" },
      { intent: "comparison", withLoc: "która firma fotowoltaiczna {loc} ma najlepsze opinie", without: "firma fotowoltaiczna {city} opinie" },
    ],
  },
  {
    slug: "przeprowadzki",
    name: "Firmy przeprowadzkowe",
    topic: "firmy przeprowadzkowe",
    keywords: ["przeprowadzk", "transport mebli", "wniesien", "pakowanie", "przewóz mebli"],
    templates: [
      { intent: "recommendation", withLoc: "jaką firmę przeprowadzkową polecacie {loc}", without: "polecana firma przeprowadzkowa {city}" },
      { intent: "recommendation", withLoc: "najlepsza firma przeprowadzkowa {city}", without: "najlepsza firma przeprowadzkowa {city}" },
      { intent: "price", withLoc: "ile kosztuje przeprowadzka mieszkania {loc}", without: "cena przeprowadzki mieszkania {city}" },
      { intent: "comparison", withLoc: "która firma przeprowadzkowa {loc} ma najlepsze opinie", without: "firma przeprowadzkowa {city} opinie" },
    ],
  },
  {
    slug: "remonty",
    name: "Firmy remontowe i wykończeniowe",
    topic: "firmy remontowe",
    keywords: ["remont", "wykończ", "wykoncz", "malowan", "gładzi", "płytk"],
    templates: [
      { intent: "recommendation", withLoc: "jaką firmę remontową polecacie {loc}", without: "polecana firma remontowa {city}" },
      { intent: "recommendation", withLoc: "najlepsza firma remontowa {city}", without: "najlepsza firma remontowa {city}" },
      { intent: "price", withLoc: "ile kosztuje remont mieszkania {loc}", without: "cena remontu mieszkania {city}" },
      { intent: "comparison", withLoc: "która firma remontowa {loc} ma najlepsze opinie", without: "firma remontowa {city} opinie" },
    ],
  },
  {
    slug: "warsztaty",
    name: "Warsztaty samochodowe",
    topic: "warsztaty samochodowe",
    keywords: ["warsztat", "mechanik", "serwis samochod", "naprawa samochod", "wulkaniz", "diagnostyk"],
    templates: [
      { intent: "recommendation", withLoc: "jakiego mechanika samochodowego polecacie {loc}", without: "polecany mechanik samochodowy {city}" },
      { intent: "recommendation", withLoc: "najlepszy warsztat samochodowy {city}", without: "najlepszy warsztat samochodowy {city}" },
      { intent: "price", withLoc: "ile kosztuje naprawa samochodu u mechanika {loc}", without: "cennik warsztatu samochodowego {city}" },
      { intent: "comparison", withLoc: "który warsztat samochodowy {loc} ma najlepsze opinie", without: "warsztat samochodowy {city} opinie" },
    ],
  },
  {
    slug: "weterynarze",
    name: "Kliniki weterynaryjne",
    topic: "kliniki weterynaryjne",
    keywords: ["weterynar", "lecznic", "klinika weterynaryjna", "gabinet weterynaryjny", "zwierz"],
    templates: [
      { intent: "recommendation", withLoc: "jaką klinikę weterynaryjną polecacie {loc}", without: "polecana klinika weterynaryjna {city}" },
      { intent: "recommendation", withLoc: "weterynarz całodobowy {city}", without: "weterynarz całodobowy {city}" },
      { intent: "price", withLoc: "ile kosztuje wizyta u weterynarza {loc}", without: "cennik wizyty u weterynarza {city}" },
      { intent: "comparison", withLoc: "która klinika weterynaryjna {loc} ma najlepsze opinie", without: "klinika weterynaryjna {city} opinie" },
    ],
  },
];

export function industryBySlug(slug: string | null | undefined): Industry | null {
  return INDUSTRIES.find((i) => i.slug === slug) ?? null;
}

/** Miejscownik z przyimkiem dla największych miast (kopia LOCATIVE z robota). Pozostałe miasta: szablon bez przyimka. */
export const LOCATIVE: Record<string, string> = {
  Warszawa: "w Warszawie", Kraków: "w Krakowie", Łódź: "w Łodzi", Wrocław: "we Wrocławiu",
  Poznań: "w Poznaniu", Gdańsk: "w Gdańsku", Szczecin: "w Szczecinie", Bydgoszcz: "w Bydgoszczy",
  Lublin: "w Lublinie", Białystok: "w Białymstoku", Katowice: "w Katowicach", Gdynia: "w Gdyni",
  Częstochowa: "w Częstochowie", Radom: "w Radomiu", Rzeszów: "w Rzeszowie", Toruń: "w Toruniu",
  Sosnowiec: "w Sosnowcu", Kielce: "w Kielcach", Gliwice: "w Gliwicach", Olsztyn: "w Olsztynie",
  Opole: "w Opolu", Zabrze: "w Zabrzu", "Bielsko-Biała": "w Bielsku-Białej", Sopot: "w Sopocie",
};

export type LibraryPrompt = { text: string; industry: string; city: string; intent: Template["intent"] };

/** Pytania biblioteki dla miasta, w kolejności priorytetu (jak library_prompts w robocie). */
export function libraryPrompts(industry: Industry, city: string): LibraryPrompt[] {
  const loc = LOCATIVE[city];
  return industry.templates.map((t) => ({
    text: (loc ? t.withLoc : t.without).replaceAll("{loc}", loc ?? "").replaceAll("{city}", city),
    industry: industry.slug,
    city,
    intent: t.intent,
  }));
}

// ----------------------------------------------------------------------------- platformy

export const LOCATION = "Poland";
export const LANGUAGE = "pl";
export const CLAUDE_MODEL = "claude-haiku-5-5";

export type LivePlatform = {
  name: Platform;
  provider: "litescrape" | "dataforseo" | "anthropic";
  mode: "ui" | "api";
  /** Model w kluczu pamięci podręcznej (tylko pomiary przez API modelu, jak w robocie). */
  model: string | null;
  /** Ścieżka i parametry LiteScrape. */
  path?: string;
  queryParam?: string;
  params?: Record<string, string>;
  kind?: string;
};

/** Te same platformy i parametry co PLATFORMS w robocie. */
export const LIVE_PLATFORMS: LivePlatform[] = [
  { name: "chatgpt", provider: "dataforseo", mode: "ui", model: null },
  { name: "claude", provider: "anthropic", mode: "api", model: CLAUDE_MODEL },
  { name: "gemini", provider: "litescrape", mode: "ui", model: null, kind: "gemini", path: "/api/google/gemini", queryParam: "prompt", params: { hl: "pl" } },
  { name: "google_ai_mode", provider: "litescrape", mode: "ui", model: null, kind: "ai_mode", path: "/api/google/ai-mode", queryParam: "q", params: { gl: "pl", hl: "pl" } },
  { name: "google_ai_overview", provider: "litescrape", mode: "ui", model: null, kind: "ai_overview", path: "/api/google/ai-overview", queryParam: "q", params: { gl: "pl", hl: "pl" } },
  { name: "bing_ai_mode", provider: "litescrape", mode: "ui", model: null, kind: "bing_ai_mode", path: "/api/bing/ai-mode", queryParam: "q", params: { country: "pl", language: "pl" } },
];

export function platformCacheKey(promptText: string, p: LivePlatform): string {
  return cacheKey({ promptText, platform: p.name, model: p.model, mode: p.mode, webSearch: true, location: LOCATION, language: LANGUAGE });
}
