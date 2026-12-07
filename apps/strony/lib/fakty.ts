/**
 * Fakty do boksów na stronie sprzedażowej. Tylko liczby oznaczone jako pewne w docs/baza-wiedzy-strona.md
 * (identyfikator w polu id), zawsze ze źródłem i rokiem, a przy danych spoza Polski z dopiskiem kraju.
 * Zmieniasz liczbę albo zdanie: najpierw popraw bazę wiedzy, potem tutaj. Boksów jest 8 (pierwszy duży na dwa rzędy),
 * żeby siatka 3 kolumn była pełna.
 */

export type Fact = {
  id: string;
  value: string;
  text: string;
  source: string;
  href: string;
  region?: string;
  color: string; // trójka RGB koloru boksu
};

const BLUE = "37 99 235";
const CYAN = "6 182 212";
const MINT = "16 185 129";
const SUN = "245 158 11";
const ROSE = "244 63 94";

export const FACTS: Fact[] = [
  {
    id: "SZY-1",
    value: "53%",
    text: "wizyt na telefonie może przepaść, gdy strona ładuje się dłużej niż 3 sekundy.",
    source: "Google, 2016",
    href: "https://blog.google/products/admanager/the-need-for-mobile-speed/",
    color: ROSE,
  },
  {
    id: "SZY-2",
    value: "+21,6%",
    text: "więcej osób kończyło wysyłanie formularza, gdy strona na telefonie przyspieszyła o 0,1 sekundy.",
    source: "Deloitte dla Google, 2020",
    href: "https://web.dev/case-studies/milliseconds-make-millions",
    color: MINT,
  },
  {
    id: "SZY-3",
    value: "3x",
    text: "wyższą konwersję miały strony firm B2B ładujące się w 1 sekundę niż te, które ładowały się 5 sekund.",
    source: "Portent, 2022",
    href: "https://www.portent.com/blog/analytics/research-site-speed-hurting-everyones-revenue.htm",
    color: BLUE,
  },
  {
    id: "WRA-1",
    value: "0,05 s",
    text: "wystarczy, żeby ocenić wygląd strony, zanim przeczyta się choć jedno słowo.",
    source: "Google Research, 2012",
    href: "https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/",
    color: SUN,
  },
  {
    id: "MOB-3",
    value: "87%",
    text: "Polaków korzysta z internetu przez smartfon, więc strona musi działać przede wszystkim na telefonie.",
    source: "GUS, 2025",
    href: "https://stat.gov.pl/dla-mediow/informacje-prasowe/polacy-online-niemal-bez-przerwy-tak-korzystamy-z-internetu,44,1.html",
    color: CYAN,
  },
  {
    id: "AI-10",
    value: "45%",
    text: "konsumentów pytało już ChatGPT lub inną AI o polecenie lokalnej firmy. Rok wcześniej 6%.",
    source: "BrightLocal, 2026",
    href: "https://www.brightlocal.com/research/local-consumer-review-survey/",
    region: "USA",
    color: MINT,
  },
  {
    id: "PL-5",
    value: "39,8%",
    text: "Polaków korzystało w 2026 roku z narzędzi AI. Rok wcześniej niecałe 23%.",
    source: "GUS, 2026",
    href: "https://stat.gov.pl/dla-mediow/informacje-prasowe/ai-zakupy-i-sprawy-urzedowe-tak-polacy-korzystaja-z-internetu-w-2026-roku,57,1.html",
    color: SUN,
  },
  {
    id: "OPI-5",
    value: "54%",
    text: "klientów po przeczytaniu dobrych opinii wchodzi na stronę firmy. Strona musi dokończyć to, co zaczęły opinie.",
    source: "BrightLocal, 2026",
    href: "https://www.brightlocal.com/research/local-consumer-review-survey/",
    region: "USA",
    color: CYAN,
  },
];

/** Dla biur nieruchomości: zamiast ogólnego faktu o stronach B2B. */
const NIE_1: Fact = {
  id: "NIE-1",
  value: "47%",
  text: "zapytań wysłanych przez strony biur nieruchomości zostało bez żadnej odpowiedzi. Szybki kontakt to łatwa przewaga.",
  source: "Mike DelPrete, 2024",
  href: "https://www.mikedp.com/articles/2024/8/13/secret-shopping-47-of-online-property-inquiries-are-ignored",
  region: "USA",
  color: BLUE,
};

export function factsFor(industrySlug?: string | null): Fact[] {
  if (industrySlug === "biura-nieruchomosci") return FACTS.map((f) => (f.id === "SZY-3" ? NIE_1 : f));
  return FACTS;
}
