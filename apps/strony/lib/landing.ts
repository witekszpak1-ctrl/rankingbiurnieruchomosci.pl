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

/** Abonament trwa co najmniej tyle miesięcy (informujemy przed płatnością, Stripe pobiera co miesiąc). */
export const MIN_MONTHS = 12;

/** Przez tyle miesięcy od płatności jednorazowej utrzymujemy stronę z panelem (decyzja właściciela 6.12.2026). */
export const HOSTING_MONTHS = 12;

/** Cennik (decyzja właściciela 6.12.2026). Kwoty w zł, bez dopisków o VAT, dopóki nie ustalimy, czy to netto, czy brutto. */
export const PLANS: Plan[] = [
  {
    id: "strona",
    name: "Strona z panelem",
    lead: "Strona, która zbiera zgłoszenia, i panel do ich obsługi.",
    price: 1999,
    monthly: 300,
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

/** "1999 zł jednorazowo" albo "300 zł miesięcznie". */
export function planAmount(plan: Plan, billing: Billing): string {
  return billing === "abonament" ? `${plan.monthly.toLocaleString("pl-PL")} zł miesięcznie` : `${plan.price.toLocaleString("pl-PL")} zł jednorazowo`;
}

/** Nagłówek i przykładowa rozmowa na stronie głównej (bez wybranej branży). */
export const GENERAL = {
  h1: ["Najpierw zrobimy", "*Ci stronę.*"],
  /** Druga, mniejsza linia nagłówka. */
  h1Sub: "Potem zdecydujesz, czy ją kupisz.",
  lead: "Wpisz adres swojej obecnej strony. W kilka minut sprawdzimy ją i udostępnimy Ci darmowy audyt, a w około 3 godziny przygotujemy nową, kompletną, szybką i nowoczesną witrynę z panelem do obsługi klientów, zoptymalizowaną pod wyszukiwarkę Google i chaty AI. Z wbudowanym CRM do zarządzania klientami, statystykami i blogiem. Bez zaliczek i bez zobowiązań.",
  chat: {
    q: "Czy jesteście otwarci w sobotę?",
    a: "Tak, w soboty od 10:00 do 14:00. Jeśli wolisz, zostaw numer telefonu, a oddzwonimy w najbliższym dniu roboczym.",
  },
};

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
    h1: ["Strona biura,", "*która zbiera*", "zgłoszenia."],
    chat: {
      q: "Jakie dokumenty są potrzebne do sprzedaży mieszkania?",
      a: "Najczęściej akt notarialny lub inny dokument własności, numer księgi wieczystej i zaświadczenie o braku zaległości w opłatach. Pomożemy skompletować resztę. Zostaw numer, oddzwonimy w godzinach pracy biura.",
    },
    heroLead:
      "Wpisz adres swojej strony. Sprawdzimy ją za darmo, a potem w ciągu 3 godzin przygotujemy nową: z formularzem wyceny na górze, ofertami, poradnikiem i panelem, w którym widać każde zgłoszenie.",
    pains: [
      {
        title: "Oferty są na portalach, a strona milczy",
        text: "Sprzedający szukają biura w Google i w czatach AI. Jeśli strona nie mówi jasno, co robisz i w jakim mieście, trafiają do konkurencji.",
      },
      {
        title: "Formularz schowany na dole",
        text: "Na nowej stronie formularz wyceny jest od razu na górze, a przycisk telefonu i WhatsApp jest zawsze pod ręką, także na telefonie.",
      },
      {
        title: "Zgłoszenia giną w skrzynce",
        text: "Każdy lead trafia do panelu z prostym CRM: etap rozmowy, notatka, historia. Cały zespół wie, kto do kogo dzwoni.",
      },
      {
        title: "Klienci pytają o to samo",
        text: "Czat AI na stronie odpowiada na pytania o wycenę, dokumenty i dojazd na podstawie treści Twojej strony, o każdej porze.",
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
    a: `${PLANS[0].name}: ${planAmount(PLANS[0], "jednorazowo")} albo ${planAmount(PLANS[0], "abonament")} w abonamencie. ${PLANS[1].name} (dodatkowe automatyzacje i wdrożenia ustalone z Tobą): ${planAmount(PLANS[1], "jednorazowo")} albo ${planAmount(PLANS[1], "abonament")}. Cena jednorazowa obejmuje ${HOSTING_MONTHS} miesięcy utrzymania strony i panelu. Abonament zawierasz na co najmniej ${MIN_MONTHS} miesięcy.`,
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
