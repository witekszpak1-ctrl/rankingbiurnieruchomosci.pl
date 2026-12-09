/**
 * Treści naszej strony sprzedażowej. Każda branża ma własny landing (/dla/<branza>) z własnymi problemami,
 * przykładami stron i frazami. Nazwa serwisu jest robocza, zmienia się w jednym miejscu (BRAND).
 */

export const BRAND = { name: "flyilo", mark: "3h" };

/** Ile najdłużej czeka się na podgląd nowej strony (obietnica na stronach i w mailach). */
export const READY_IN = "w ciągu 3 godzin";

/** Ile dni podgląd nowej strony jest bezpłatny (generator, mail z linkiem, regulamin). */
export const PREVIEW_DAYS = 14;

export type PlanId = "strona" | "pro";
export type Billing = "jednorazowo" | "abonament";
export type Plan = {
  id: PlanId;
  name: string;
  lead: string;
  price: number; // zł, płatność jednorazowa
  monthly: number; // zł miesięcznie w abonamencie
  features: string[];
};

/**
 * Zakup na raty (Witek 9.12.2026): tyle rat miesięcznych, potem koniec płatności, strona jest klienta na własność.
 * To nie abonament ani wynajem - w tekstach dla klientów nie używamy słowa "abonament". W kodzie wariant nadal nazywa się "abonament".
 */
export const RATY = 12;
/** Stara nazwa (umowa na co najmniej tyle miesięcy) - dziś to liczba rat. */
export const MIN_MONTHS = RATY;

/** Przez tyle miesięcy od płatności jednorazowej utrzymujemy stronę z panelem (decyzja właściciela 6.12.2026). */
export const HOSTING_MONTHS = 12;

/** Cennik (decyzja właściciela 6.12.2026, raty 12 × 249 zł od 9.12.2026). Kwoty w zł brutto. monthly = jedna rata. */
export const PLANS: Plan[] = [
  {
    id: "strona",
    name: "Strona z panelem",
    lead: "Strona, która zbiera zgłoszenia, i panel do ich obsługi.",
    price: 1999,
    monthly: 249,
    features: ["Nowa strona na Twojej domenie", "Wbudowany CRM: leady i etapy rozmów", "Blog i frazy dla Twojego miasta", "Czat AI na stronie i baza wiedzy", "Poprawki według Twoich uwag przed publikacją"],
  },
  {
    id: "pro",
    name: "Strona z automatyzacjami",
    lead: "Pakiet Strona z panelem plus automatyzacje i wdrożenia dopasowane do Twojej firmy.",
    price: 3999,
    monthly: 500,
    features: ["Wszystko z pakietu Strona z panelem", "Więcej automatyzacji w obsłudze klientów", "Wdrożenia według ustaleń z Tobą", "Zakres ustalamy razem po zamówieniu"],
  },
];

export const PRICE_FROM = PLANS[0].price;

export function getPlan(id: string | null | undefined): Plan | null {
  return PLANS.find((p) => p.id === id) ?? null;
}

export function isBilling(v: string | null | undefined): v is Billing {
  return v === "jednorazowo" || v === "abonament";
}

/** Łączna cena zakupu na raty (np. 12 × 249 zł = 2 988 zł). */
export function totalInstallments(plan: Plan): number {
  return plan.monthly * RATY;
}

/** "1 999 zł jednorazowo" albo "12 × 249 zł na raty". */
export function planAmount(plan: Plan, billing: Billing): string {
  return billing === "abonament" ? `${RATY} × ${plan.monthly.toLocaleString("pl-PL")} zł na raty` : `${plan.price.toLocaleString("pl-PL")} zł jednorazowo`;
}

/** Nagłówek i przykładowa rozmowa na stronie głównej (bez wybranej branży). */
export const GENERAL = {
  h1: ["Klienci pytają ChatGPT", "o firmę w mieście.", "*Czy poleca Ciebie?*"],
  /** Druga, mniejsza linia nagłówka. */
  h1Sub: "Zrobimy Ci stronę, którą AI rozumie. Zapłacisz, gdy Ci się spodoba.",
  lead: "Wpisz adres swojej strony. Za darmo sprawdzimy, czy ChatGPT, Gemini i Google AI mogą ją przeczytać i zrozumieć, czym się zajmujesz i gdzie działasz. W około 3 godziny przygotujemy nową stronę przyjazną AI i Google, z odpowiedziami na pytania klientów na samej górze i panelem do obsługi zgłoszeń. Bez zaliczek i bez zobowiązań.",
  chat: {
    q: "Czy jesteście otwarci w sobotę?",
    a: "Tak, w soboty od 10:00 do 14:00. Jeśli wolisz, zostaw numer telefonu, a oddzwonimy w najbliższym dniu roboczym.",
  },
};

/** Lista "Co ma strona przyjazna AI" na stronie głównej. */
export const AI_READY: { title: string; text: string }[] = [
  { title: "Odpowiedź na górze strony", text: "Pierwsze zdanie mówi, kim jesteś, gdzie działasz i w czym jesteś najlepszy. Tak samo na każdej podstronie." },
  { title: "Dane firmy dla AI i Google", text: "Nazwa, adres, telefon i godziny zapisane w schema.org, wszędzie takie same." },
  { title: "Opis firmy w pliku llms.txt", text: "Krótki opis usług i miasta przygotowany specjalnie dla asystentów AI." },
  { title: "Otwarte roboty AI", text: "Roboty ChatGPT, Claude, Perplexity i Google mogą czytać stronę i ją cytować." },
  { title: "Strona dla każdej usługi i okolicy", text: "Osobne podstrony z konkretami, które AI może zacytować, zamiast jednej ogólnej." },
  { title: "Pytania klientów z odpowiedziami", text: "FAQ i poradnik z liczbami i źródłami. Takie treści asystenci cytują najchętniej." },
];

export type Industry = {
  slug: string;
  name: string; // "Biura nieruchomości"
  forWhom: string; // "dla biur nieruchomości"
  heroTitle: string;
  /** Duży nagłówek na górze landingu, w liniach; fragment w *gwiazdkach* dostaje gradient. */
  h1: string[];
  heroLead: string;
  /** Przykładowa rozmowa z czatem AI na stronie tej branży. */
  chat: { q: string; a: string };
  pains: { title: string; text: string }[];
  examples: string[]; // slugi przykładowych stron
  faq: { q: string; a: string }[];
};

export const INDUSTRIES: Industry[] = [
  {
    slug: "biura-nieruchomosci",
    name: "Biura nieruchomości",
    forWhom: "dla biur nieruchomości",
    heroTitle: "Strona biura nieruchomości, która zbiera zgłoszenia od sprzedających",
    h1: ["Klienci pytają ChatGPT", "o biuro nieruchomości.", "*Czy poleca Ciebie?*"],
    chat: {
      q: "Jakie dokumenty są potrzebne do sprzedaży mieszkania?",
      a: "Najczęściej akt notarialny lub inny dokument własności, numer księgi wieczystej i zaświadczenie o braku zaległości w opłatach. Pomożemy skompletować resztę. Zostaw numer, oddzwonimy w godzinach pracy biura.",
    },
    heroLead:
      "Wpisz adres swojej strony. Za darmo sprawdzimy, czy daje ChatGPT, Gemini i Google AI powód, żeby polecić właśnie Ciebie. W około 3 godziny przygotujemy nową stronę, którą AI i Google czytają bez problemu, z panelem do obsługi zgłoszeń. Płacisz dopiero, gdy Ci się spodoba.",
    pains: [
      {
        title: "Strona nie mówi, gdzie i w czym jesteś najlepszy",
        text: "AI poleca biura, o których wie, w jakim mieście i dzielnicach działają i czym się zajmują. Na nowej stronie mówi o tym już pierwsze zdanie.",
      },
      {
        title: "AI czyta katalogi zamiast Twojej strony",
        text: "Gdy na stronie nie ma konkretów, asystenci biorą wiedzę z katalogów i portali. Nowa strona ma usługi, dzielnice, ceny i odpowiedzi na pytania, które AI może zacytować.",
      },
      {
        title: "Szablon z programu do ofert",
        text: "Sama lista ogłoszeń nie odpowiada na żadne pytanie sprzedającego. Dodajemy poradnik: dokumenty, koszty, czas sprzedaży, z odpowiedzią na górze każdej strony.",
      },
      {
        title: "Roboty AI nie mają wstępu",
        text: "Zablokowane roboty AI, brak danych firmy dla wyszukiwarek, wolna strona na telefonie. Nowa strona ma dane schema.org, plik llms.txt i otwarte roboty asystentów.",
      },
    ],
    examples: ["demo", "zielony-dom", "atelier-mieszkan"],
    faq: [
      {
        q: "Skąd weźmiecie treści do mojej strony?",
        a: "Z Twojej obecnej strony: usługi, oferty, dane kontaktowe, zdjęcia i logo. Nie kopiujemy jej 1:1, układamy treści od nowa tak, żeby strona zbierała zgłoszenia.",
      },
      {
        q: "Co z artykułami na blogu?",
        a: "Na start dostajesz 3 artykuły przygotowane dla biur nieruchomości. Są ukryte przed Google, dopóki ich nie zatwierdzisz albo nie podmienisz na własne.",
      },
      {
        q: "Moi klienci nie pytają AI. Po co mi to?",
        a: "W 2026 roku z narzędzi AI korzystało już 39,8% Polaków, rok wcześniej niecałe 23% (GUS). A od października 2025 Google ma po polsku Tryb AI, więc odpowiedź AI widzi nawet ktoś, kto nigdy nie otworzył ChatGPT.",
      },
      {
        q: "Gwarantujecie, że ChatGPT mnie poleci?",
        a: "Nie, i nikt uczciwy tego nie zagwarantuje. Google też pisze, że do odpowiedzi AI nie ma drogi na skróty. Dajemy stronę, którą AI łatwo przeczyta i zrozumie, a reszta zależy też od opinii i obecności Twojej firmy w sieci.",
      },
      {
        q: "Mam oferty na Otodom. To nie wystarczy?",
        a: "Portal pokaże ogłoszenie, ale nie powie, że jesteś najlepszym biurem na danym osiedlu. To musi powiedzieć Twoja strona.",
      },
      {
        q: "Czy to nie jest zwykłe SEO?",
        a: "W dużej części tak: to, co lubi AI (jasna treść, dane firmy, szybkość), pomaga też w Google. Dlatego dostajesz jedno i drugie w jednej stronie.",
      },
      {
        q: "Czy zobaczę frazy dla mojego miasta?",
        a: "Tak. W panelu jest lista fraz, które wpisują klienci szukający biura w Twoim mieście, z informacją, czy już są na stronie i gdzie je dodać.",
      },
    ],
  },
];

export function getIndustry(slug: string): Industry | null {
  return INDUSTRIES.find((i) => i.slug === slug) ?? null;
}

export const COMMON_FAQ: { q: string; a: string }[] = [
  { q: "Czy analiza i podgląd strony są naprawdę bezpłatne?", a: "Tak. Analiza i podgląd nowej strony nic nie kosztują i do niczego nie zobowiązują. Płacisz tylko, jeśli chcesz zatrzymać stronę." },
  { q: "Ile to trwa?", a: "Raport z analizy widzisz od razu. Nową stronę przygotowujemy w ciągu 3 godzin, link do podglądu wysyłamy na e-mail." },
  {
    q: "Ile kosztuje strona?",
    a: `${PLANS[0].name}: ${planAmount(PLANS[0], "jednorazowo")} albo ${planAmount(PLANS[0], "abonament")} (razem ${totalInstallments(PLANS[0]).toLocaleString("pl-PL")} zł). Po ${RATY} ratach koniec płatności. W obu wariantach kupujesz stronę na własność - to nie wynajem ani abonament. Ceny brutto.`,
  },
  { q: "Czy mogę wprowadzić poprawki?", a: "Tak. W podglądzie z boku jest panel, w którym opiszesz poprawki, zadasz pytanie albo zamówisz stronę." },
  { q: "Czy strona będzie szybka?", a: "Budujemy ją z gotowych, lekkich bloków i projektujemy pod najwyższy wynik w Google PageSpeed. Wynik zobaczysz w raporcie przed zakupem." },
  { q: "Czy strona może działać na mojej obecnej domenie?", a: "Tak. Po zakupie podłączamy stronę do Twojej domeny." },
];

/** Nasze działające strony pokazane w sekcji przykładów (zrzuty: scripts/zrzuty.mjs). */
export const REALIZATIONS: { name: string; host: string; url: string; img: string; text: string }[] = [
  {
    name: "AI Stats",
    host: "aistats.pl",
    url: "https://aistats.pl/",
    img: "/landing/realizacja-aistats.webp",
    text: "Sprawdza, czy ChatGPT, Gemini, Claude i inne asystenty AI polecają firmę.",
  },
  {
    name: "Witek w Tajlandii",
    host: "witekwtajlandii.pl",
    url: "https://www.witekwtajlandii.pl/",
    img: "/landing/realizacja-witekwtajlandii.webp",
    text: "Nieruchomości na Koh Samui i Koh Phangan: oferty, wynajem, blog i baza wiedzy.",
  },
  {
    name: "Magnolia Villas",
    host: "magnoliakohsamui.com",
    url: "https://magnoliakohsamui.com/",
    img: "/landing/realizacja-magnolia.webp",
    text: "Wille z prywatnym basenem na Koh Samui, z wyszukiwarką wolnych terminów.",
  },
];

/** Przykładowe strony, dla których jest zrzut ekranu w public/landing/strona-<slug>.webp. */
export const SITE_SHOTS = new Set(["demo", "zielony-dom", "atelier-mieszkan"]);
