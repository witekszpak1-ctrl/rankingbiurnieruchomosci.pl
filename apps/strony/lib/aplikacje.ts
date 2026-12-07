/**
 * Treści strony /aplikacje: aplikacje AI, automatyzacje i systemy na zamówienie.
 * Zasady oferty (Witek 6.12.2026): najpierw robimy, klient płaci dopiero, gdy aplikacja mu pasuje.
 * Bez przedpłat, zadatków i umów na start. Ceny 10, 20 albo 30 tys. zł zamiast 100, 200, 500 tys. zł.
 * Po zapłacie klient dostaje kod aplikacji na własność (decyzja Witka 6.12.2026).
 */

export type AppIdea = { key: string; title: string; text: string; tint: "t-blue" | "t-sun" | "t-lilac" | "t-mint" };

export const APPS_HERO = {
  h1: ["Powiedz, czego potrzebujesz.", "*My to zbudujemy.*"],
  h1Sub: "Zapłacisz dopiero, gdy aplikacja będzie Ci pasować.",
  lead: "Aplikacje AI, automatyzacje, CRM-y, generatory ofert i systemy szyte na miarę Twojej firmy. Aplikacje, które jeszcze niedawno kosztowały 100, 200, a nawet 500 tysięcy złotych, robimy za 10, 20 albo 30 tysięcy, i to dużo szybciej.",
};

/** Przykłady aplikacji (kafelki). Kolejność = kolejność na stronie. */
export const APP_IDEAS: AppIdea[] = [
  { key: "asystent", tint: "t-blue", title: "Asystent AI dla firmy", text: "Odpowiada klientom i pracownikom na podstawie Twoich dokumentów, cenników i procedur, o każdej porze." },
  { key: "crm", tint: "t-mint", title: "CRM szyty na miarę", text: "Klienci, etapy sprzedaży, zadania i przypomnienia ułożone tak, jak naprawdę pracuje Twój zespół." },
  { key: "oferty", tint: "t-sun", title: "Generator ofert", text: "Oferta w PDF z Twoim logo, cennikiem i zdjęciami, gotowa po kilku kliknięciach zamiast godziny w Wordzie." },
  { key: "zapytania", tint: "t-lilac", title: "Automatyczna obsługa zapytań", text: "Maile, formularze i wiadomości w jednym miejscu. AI je sortuje, przygotowuje odpowiedź i przypisuje osobę." },
  { key: "dokumenty", tint: "t-blue", title: "Odczyt dokumentów przez AI", text: "Faktury, umowy, zamówienia i CV czytane automatycznie. Dane trafiają do arkusza albo systemu bez przepisywania." },
  { key: "portal", tint: "t-mint", title: "Portal dla klientów", text: "Klient loguje się i sam sprawdza status zamówienia, dokumenty i faktury, zamiast do Ciebie dzwonić." },
  { key: "rezerwacje", tint: "t-sun", title: "Rezerwacje i grafiki", text: "Kalendarz wizyt, sal albo sprzętu z przypomnieniami i płatnością online." },
  { key: "raporty", tint: "t-lilac", title: "Raporty i pulpity", text: "Sprzedaż, koszty i wyniki zespołu z kilku systemów na jednym ekranie, aktualne każdego dnia." },
  { key: "kalkulatory", tint: "t-blue", title: "Kalkulatory i wyceny online", text: "Klient sam liczy cenę na Twojej stronie, a Ty dostajesz gotowe zapytanie z wyceną." },
  { key: "integracje", tint: "t-mint", title: "Integracje systemów", text: "Łączymy księgowość, sklep, CRM i arkusze, żeby nikt nie przenosił danych ręcznie." },
  { key: "teren", tint: "t-sun", title: "Aplikacja dla ludzi w terenie", text: "Handlowcy, serwisanci i ekipy: zlecenia, zdjęcia, podpis klienta i raport prosto z telefonu." },
  { key: "marketing", tint: "t-lilac", title: "Automatyzacja marketingu", text: "Posty, newslettery i opisy produktów pisane przez AI w Twoim stylu, do akceptacji jednym kliknięciem." },
];

/** "Zamiast" i "teraz" dla każdej aplikacji z APP_IDEAS (sekcja Co robimy). Bez wymyślonych liczb. */
export const APP_BEFORE_AFTER: Record<string, { before: string; after: string }> = {
  asystent: { before: "Te same pytania klientów i pracowników, w kółko, także wieczorem", after: "AI odpowiada z Twoich dokumentów i cenników, o każdej porze" },
  crm: { before: "Klienci w Excelu, notatkach i głowach handlowców", after: "Każdy klient, etap i zadanie w jednym miejscu, z przypomnieniami" },
  oferty: { before: "Godzina w Wordzie nad każdą ofertą", after: "Oferta w PDF z logo i cennikiem po kilku kliknięciach" },
  zapytania: { before: "Zapytania giną między mailem, telefonem i WhatsAppem", after: "Wszystko w jednej skrzynce, AI sortuje i szykuje odpowiedź" },
  dokumenty: { before: "Ręczne przepisywanie faktur i umów", after: "AI czyta dokument, dane same trafiają do systemu" },
  portal: { before: "Telefony klientów: na jakim etapie jest moja sprawa?", after: "Klient sam sprawdza status i dokumenty w portalu" },
  rezerwacje: { before: "Terminy w zeszycie i nieodebrane telefony", after: "Rezerwacja online z przypomnieniem i płatnością" },
  raporty: { before: "Wyniki zbierane co miesiąc z kilku programów", after: "Jeden pulpit, aktualny każdego dnia" },
  kalkulatory: { before: "Każda wycena to telefon i czekanie klienta", after: "Klient sam liczy cenę, Ty dostajesz gotowe zapytanie" },
  integracje: { before: "Te same dane wpisywane w trzech programach", after: "Programy wymieniają dane same" },
  teren: { before: "Papierowe protokoły i zdjęcia na prywatnych telefonach", after: "Zlecenie, zdjęcia i podpis klienta w aplikacji" },
  marketing: { before: "Posty i newslettery pisane po godzinach", after: "AI pisze w Twoim stylu, Ty akceptujesz jednym kliknięciem" },
};

/** Porównanie: tak to zwykle wyglądało i tak jest u nas. */
export const APPS_VS = {
  before: {
    title: "Tak było",
    price: "100-500 tys. zł",
    points: ["Długa specyfikacja, zanim ktoś zacznie pracę", "Umowa i zaliczka przed startem", "Długie czekanie na pierwszą działającą wersję", "Ryzyko po Twojej stronie"],
  },
  after: {
    title: "U nas",
    price: "10-30 tys. zł",
    points: ["Opisujesz, czego potrzebujesz, własnymi słowami", "Bez przedpłat, zadatków i umów na start", "Najpierw pokazujemy działającą aplikację", "Płacisz dopiero, gdy Ci pasuje", "Po zapłacie kod jest Twój"],
  },
  why: "Skąd taka różnica? Budujemy z pomocą AI i z gotowych, sprawdzonych elementów: logowania, panelu, bazy danych, płatności, maili i czatu AI. Płacisz tylko za to, co jest wyjątkowe w Twojej firmie.",
};

export const APPS_STEPS = [
  { tint: "t-blue", title: "Opisz, czego potrzebujesz", text: "Własnymi słowami, bez specyfikacji. Wystarczy kilka zdań w formularzu." },
  { tint: "t-sun", title: "Dopytamy i podamy cenę", text: "Odezwiemy się, żeby zrozumieć, jak pracujesz. Cenę znasz, zanim zaczniemy." },
  { tint: "t-lilac", title: "Zrobimy pierwszą wersję", text: "Pokażemy Ci działającą aplikację, nie slajdy. Poprawiamy według Twoich uwag." },
  { tint: "t-mint", title: "Zapłać, gdy pasuje", text: "Płacisz dopiero za gotową aplikację i dostajesz jej kod na własność. Jeśli Ci nie odpowiada, nic nie płacisz." },
] as const;

/** Przykładowe progi cen (decyzja Witka: 10, 20, 30 tys. zł). Dokładną cenę podajemy po rozmowie. */
export const APPS_PRICES = [
  { price: "10 000 zł", title: "Prostsza aplikacja", text: "Jedno narzędzie albo automatyzacja, np. generator ofert, kalkulator wyceny, odczyt faktur." },
  { price: "20 000 zł", title: "Aplikacja z panelem", text: "Kilka modułów i użytkowników, np. CRM, portal dla klientów, asystent AI na Twoich dokumentach." },
  { price: "30 000 zł", title: "Większy system", text: "Wiele modułów i integracje z systemami, z których już korzystasz." },
];

export const APPS_FAQ: { q: string; a: string }[] = [
  { q: "Czy naprawdę nic nie płacę z góry?", a: "Tak. Nie bierzemy przedpłat ani zadatków i nie podpisujemy umów na start. Płacisz dopiero wtedy, gdy gotowa aplikacja Ci pasuje." },
  { q: "A jeśli aplikacja mi się nie spodoba?", a: "Poprawimy ją według Twoich uwag. Jeśli nadal nie będzie Ci odpowiadać, nic nie płacisz i niczego nam nie jesteś winien." },
  {
    q: "Czyja jest aplikacja po zapłacie?",
    a: "Twoja. Po zapłacie przekazujemy Ci cały kod aplikacji na własność, razem z prawami autorskimi. Przepisy wymagają do tego krótkiej pisemnej umowy przeniesienia praw, którą podpisujemy dopiero wtedy, nie na start. Aplikację możesz potem rozwijać sam albo z dowolną firmą.",
  },
  { q: "Muszę przygotować specyfikację?", a: "Nie. Opisz własnymi słowami, co ma robić aplikacja i jak dziś to robisz. Resztę dopytamy." },
  { q: "Ile to kosztuje?", a: "10, 20 albo 30 tysięcy złotych, zależnie od wielkości aplikacji. Dokładną cenę podajemy po rozmowie, zanim zaczniemy pracę." },
  { q: "Ile to trwa?", a: "Zależy od wielkości aplikacji. Dzięki AI i gotowym elementom pierwszą wersję pokazujemy dużo szybciej niż tradycyjne firmy programistyczne. Termin podajemy razem z ceną." },
  { q: "Czy aplikacja musi mieć AI?", a: "Nie. Robimy też zwykłe aplikacje, systemy i integracje. AI dodajemy tam, gdzie oszczędza czas Tobie albo Twoim klientom." },
  { q: "Robicie tylko to, co jest na liście?", a: "Nie, to tylko przykłady. Robimy każdą aplikację na zamówienie. Opisz, czego potrzebujesz, a powiemy, jak to zrobimy." },
];

/**
 * Pokaz realizacji na /aplikacje (Witek 7.12.2026): zrzuty z własnego CRM Witka i z aplikacji OfertaFlow (strona oferty
 * dla klienta końcowego). Zrzuty na danych demo, bez danych klientów (public/landing/app-*.webp, 2560 i 1280 px).
 */
export type AppShot = { key: string; title: string; text: string; img: string; alt: string; url: string };

export const APPS_CRM = {
  eyebrow: "Realizacja: CRM",
  title: "Tak wygląda *CRM, który zbudowaliśmy*",
  text: "Nasz własny system do sprzedaży nieruchomości. Używamy go codziennie: leady, AI, filmy, reklamy i raporty w jednym miejscu. Każdy z tych modułów może być w Twojej aplikacji.",
  chip: "CRM na zamówienie, dane przykładowe",
  host: "crm.twojafirma.pl",
};

export const APPS_CRM_TABS: AppShot[] = [
  { key: "leady", title: "Leady", text: "lejek sprzedaży", img: "crm-leady", url: "/leady", alt: "CRM: leady z reklam i formularzy na tablicy etapów sprzedaży" },
  { key: "asystent", title: "Asystent AI", text: "zna Twoje oferty", img: "crm-asystent", url: "/asystent", alt: "CRM: asystent AI odpowiada na pytania o oferty, ceny i proces zakupu" },
  { key: "content", title: "Content Studio", text: "filmy i posty", img: "crm-content", url: "/content-studio", alt: "CRM: Content Studio, tablica filmów od pomysłu do publikacji" },
  { key: "reklamy", title: "Reklamy", text: "wydatki i leady", img: "crm-reklamy", url: "/reklamy", alt: "CRM: pulpit reklam Meta z wydatkami, leadami i kosztem leada" },
  { key: "raporty", title: "Raporty", text: "lejek i konwersja", img: "crm-raporty", url: "/raporty", alt: "CRM: raporty z lejkiem konwersji i trendem miesięcznym" },
];

/** Ciemna prezentacja CRM (slajdy z opisem, zrzuty w trybie ciemnym: public/landing/app-crm-<img>-dark.webp). */
export const APPS_CRM_SLIDES: { key: string; title: string; text: string; points: string[]; img: string; url: string; alt: string }[] = [
  { key: "pulpit", title: "Pulpit dnia", text: "Rano otwierasz jeden ekran i wiesz, czym się zająć: nowe leady, zadania na dziś, spotkania i wiadomości.", points: ["Zadania i zaległości zespołu", "Ostatnie leady z każdego źródła", "Kalendarz na dziś"], img: "pulpit", url: "/", alt: "CRM w trybie ciemnym: pulpit z leadami, zadaniami i kalendarzem" },
  { key: "leady", title: "Leady i lejek sprzedaży", text: "Każde zapytanie z reklam, formularzy i WhatsAppa trafia od razu na tablicę. Przeciągasz klienta do kolejnego etapu.", points: ["Gorące, ciepłe i zimne leady", "Źródło leada przy każdej karcie", "Filtr: moje, oczekujące, bez odpowiedzi"], img: "leady", url: "/leady", alt: "CRM w trybie ciemnym: tablica leadów z etapami sprzedaży" },
  { key: "asystent", title: "Asystent AI", text: "Zna oferty, cenniki i dokumenty firmy. Odpowiada handlowcom i klientom w kilka sekund, o każdej porze.", points: ["Odpowiedzi z aktualnych ofert", "Tryb dla zespołu i dla klienta", "Wybór modelu AI"], img: "asystent", url: "/asystent", alt: "CRM w trybie ciemnym: asystent AI z przykładowymi pytaniami o oferty" },
  { key: "content", title: "Content Studio", text: "Filmy i posty od pomysłu, przez scenariusz i nagranie, do publikacji. Cały zespół widzi, co jest na jakim etapie.", points: ["Tablica od pomysłu do publikacji", "Shorts, Reels, YouTube", "Kalendarz publikacji"], img: "content", url: "/content-studio", alt: "CRM w trybie ciemnym: Content Studio z tablicą filmów" },
  { key: "reklamy", title: "Reklamy Meta", text: "Wydatki, leady i koszt leada dzień po dniu. Widać, które reklamy dają dobrych klientów, a które tylko kliknięcia.", points: ["Wydatki i leady na jednym wykresie", "Koszt dobrego leada", "Najlepsze i najsłabsze reklamy"], img: "reklamy", url: "/reklamy", alt: "CRM w trybie ciemnym: pulpit reklam Meta z wykresem wydatków i leadów" },
  { key: "raporty", title: "Raporty", text: "Lejek konwersji, utracone leady i trend miesięczny. Bez Excela i bez sklejania danych z kilku miejsc.", points: ["Wskaźnik konwersji i utraty", "Lejek od leada do sprzedaży", "Trend z 12 miesięcy"], img: "raporty", url: "/raporty", alt: "CRM w trybie ciemnym: raporty z lejkiem konwersji" },
  { key: "deale", title: "Transakcje", text: "Każda sprzedaż z kwotą, etapem i prowizją handlowca. Wiesz, ile pieniędzy jest w drodze.", points: ["Etapy transakcji", "Prowizje zespołu", "Historia klienta"], img: "deale", url: "/deale", alt: "CRM w trybie ciemnym: lista transakcji" },
  { key: "mailing", title: "Mailing i automatyzacje", text: "Kampanie e-mail, listy i automatyczne ścieżki: powitanie, przypomnienie, ponowny kontakt.", points: ["Listy i segmenty", "Szablony wiadomości", "Automatyczne ścieżki"], img: "mailing", url: "/mailing", alt: "CRM w trybie ciemnym: mailing i automatyzacje" },
];

export const APPS_OFFER = {
  eyebrow: "Realizacja: generator ofert",
  title: "Oferta, którą *klient klika, a nie czyta*",
  text: "OfertaFlow to aplikacja do ofert dla firm cateringowych. Klient dostaje link do strony oferty: wybiera wariant, cena przelicza się od razu, pyta AI o szczegóły i akceptuje ofertę jednym kliknięciem. Firma widzi, co klient oglądał.",
  chip: "Oferta dla klienta, dane przykładowe",
  host: "oferta.twojafirma.pl",
};

export const APPS_OFFER_TABS: AppShot[] = [
  { key: "start", title: "Strona oferty", text: "zamiast PDF", img: "oferta-start", url: "/oferta", alt: "Strona oferty cateringu dla klienta: nagłówek, termin, liczba gości i cena" },
  { key: "warianty", title: "Warianty", text: "cena liczy się sama", img: "oferta-warianty", url: "/oferta#menu", alt: "Strona oferty: wybór wariantu menu i dodatków z przeliczeniem ceny" },
  { key: "cena", title: "Cena i akceptacja", text: "jednym kliknięciem", img: "oferta-cena", url: "/oferta#cena", alt: "Strona oferty: rozbicie ceny, VAT, płatności i przycisk akceptacji" },
  { key: "plan", title: "Plan dnia", text: "godzina po godzinie", img: "oferta-plan", url: "/oferta#plan", alt: "Strona oferty: plan wydarzenia godzina po godzinie i zespół" },
  { key: "tablica", title: "Panel firmy", text: "wszystkie oferty", img: "oferta-tablica", url: "/panel/oferty", alt: "Panel firmy: tablica ofert od szkicu do akceptacji" },
];

/** Moduły z naszych systemów, które mogą trafić do aplikacji klienta (lista funkcji). */
export const APPS_MODULES: { title: string; items: string[] }[] = [
  {
    title: "Sprzedaż i klienci",
    items: [
      "Leady z formularzy, reklam Meta i WhatsAppa w jednym miejscu",
      "Lejek sprzedaży na tablicy: przeciągasz klienta do kolejnego etapu",
      "Kontakty, transakcje i prowizje handlowców",
      "Zadania, przypomnienia i plan dnia dla każdego",
      "Kalendarz zespołu połączony z Kalendarzem Google",
      "Katalog produktów albo ofert ze zdjęciami i cenami",
    ],
  },
  {
    title: "AI w codziennej pracy",
    items: [
      "Asystent AI, który zna Twoje oferty, cenniki i dokumenty",
      "Agent AI: mówisz albo piszesz zadanie, a on je wykonuje",
      "Odczyt dokumentów i umów przez AI",
      "AI pisze odpowiedzi, opisy i posty w Twoim stylu",
      "Research: AI sprawdza nowe firmy i projekty, zanim trafią do oferty",
    ],
  },
  {
    title: "Marketing i reklamy",
    items: [
      "Content Studio: filmy i posty od pomysłu, przez scenariusz, do publikacji",
      "Publikacja na Instagramie, Facebooku i YouTube z jednego miejsca",
      "Pulpit reklam Meta: wydatki, leady i koszt leada dzień po dniu",
      "Najlepsze i najsłabsze reklamy według jakości leadów, nie tylko kliknięć",
      "Blog i strony ofert zasilane z systemu",
    ],
  },
  {
    title: "Komunikacja i automatyzacje",
    items: [
      "Mailing i kampanie e-mail z listami, segmentami i szablonami",
      "WhatsApp i SMS w tym samym okienku co e-mail",
      "Automatyczne ścieżki: powitanie, przypomnienie, ponowny kontakt",
      "Nagrania rozmów telefonicznych przy kliencie",
      "Powiadomienia dla zespołu o nowych leadach i terminach",
    ],
  },
  {
    title: "Oferty i dokumenty",
    items: [
      "Oferta jako strona dla klienta zamiast PDF",
      "Warianty i dodatki z automatycznym przeliczeniem ceny",
      "Akceptacja oferty online i informacja, co klient oglądał",
      "Umowy, faktury i dokumenty przy kliencie",
      "Portal klienta: dokumenty i status sprawy bez dzwonienia",
    ],
  },
  {
    title: "Wyniki i kontrola",
    items: [
      "Raporty: lejek, konwersja, utracone leady, trend miesięczny",
      "Statystyki kanałów i kampanii",
      "Role i uprawnienia: każdy widzi tylko swoje",
      "Historia zmian i dziennik działań",
    ],
  },
];

/**
 * Pytania kwalifikacyjne w formularzu na /aplikacje (wybór z listy, bez pisania). Odpowiedzi trafiają do zapytania
 * w panelu, żeby przed rozmową było wiadomo: kto pisze, jaki problem, ile czasu zabiera, budżet i termin.
 */
export type QualifyQuestion = { name: string; label: string; multi?: boolean; options: string[] };

export const QUALIFY: QualifyQuestion[] = [
  {
    name: "branza",
    label: "Branża",
    options: [
      "Nieruchomości",
      "Budowlanka i remonty",
      "OZE i instalacje",
      "Biuro rachunkowe",
      "Gabinet (medyczny, beauty, weterynarz)",
      "Warsztat i serwis",
      "Transport i przeprowadzki",
      "Gastronomia i catering",
      "Sklep internetowy",
      "Szkoła i kursy",
      "Agencja i usługi B2B",
      "Produkcja i hurt",
      "Inna",
    ],
  },
  { name: "zespol", label: "Ile osób pracuje w firmie?", options: ["Tylko ja", "2-5", "6-20", "21-50", "Ponad 50"] },
  {
    name: "problem",
    label: "Co najbardziej zabiera Wam czas? (możesz zaznaczyć kilka)",
    multi: true,
    options: [
      "Przepisywanie danych między programami",
      "Gubione zapytania i wolne odpowiedzi klientom",
      "Oferty i wyceny robione ręcznie",
      "Telefony klientów o status zlecenia",
      "Faktury, umowy i dokumenty",
      "Grafik, rezerwacje i terminy",
      "Raporty zbierane z kilku miejsc",
      "Wiedza tylko w głowach pracowników",
      "Coś innego",
    ],
  },
  { name: "czas", label: "Ile godzin tygodniowo to zabiera całemu zespołowi?", options: ["Do 5 godzin", "5-10 godzin", "10-20 godzin", "Ponad 20 godzin", "Nie wiem"] },
  {
    name: "narzedzia",
    label: "Z czego korzystacie teraz? (możesz zaznaczyć kilka)",
    multi: true,
    options: ["Excel albo Arkusze Google", "Papier i notatki", "Program księgowy (Subiekt, Optima, Fakturownia)", "CRM (np. Pipedrive, HubSpot)", "Poczta i WhatsApp", "Własny system", "Nic na stałe"],
  },
  { name: "budzet", label: "Budżet na rozwiązanie", options: ["Do 10 tys. zł", "10-20 tys. zł", "20-30 tys. zł", "Ponad 30 tys. zł", "Jeszcze nie wiem"] },
  { name: "termin", label: "Kiedy chcesz zacząć?", options: ["Jak najszybciej", "W ciągu miesiąca", "W ciągu kwartału", "Na razie sprawdzam możliwości"] },
  { name: "rola", label: "Kim jesteś w firmie?", options: ["Właściciel", "Członek zarządu albo menedżer", "Pracownik"] },
];

/** Odpowiedzi z formularza jako tekst do zapytania ("Branża: ..."), tylko z opcji z listy. */
export function qualifyText(get: (name: string) => string[]): string {
  const lines: string[] = [];
  for (const q of QUALIFY) {
    const picked = get(q.name).filter((v) => q.options.includes(v));
    const vals = q.multi ? picked : picked.slice(0, 1);
    if (vals.length) lines.push(`${q.label.replace(/ \(.*\)$/, "").replace(/\?$/, "")}: ${vals.join(", ")}`);
  }
  return lines.join("\n");
}

/** Sekcja "Rozwiązujemy problemy": problem firmy, co budujemy, efekt. Efekty to szacunki z researchu (docs/aplikacje-wiedza.md). */
export type AppProblem = { problem: string; solution: string; gain: string };

export const APPS_PROBLEMS_HEAD = {
  eyebrow: "Problemy, nie aplikacje",
  title: "Nie sprzedajemy aplikacji. *Rozwiązujemy problemy.*",
  text: "Zaczynamy od tego, co w Twojej firmie zabiera czas i pieniądze. Aplikacja to tylko sposób, żeby to zniknęło.",
};

export const APPS_PROBLEMS: AppProblem[] = [
  { problem: "Zapytania giną w mailach i na WhatsAppie", solution: "Jedna skrzynka na wszystkie zapytania, AI sortuje je i szykuje odpowiedź", gain: "odpowiedź w minuty zamiast godzin" },
  { problem: "Oferta zajmuje godzinę w Wordzie", solution: "Generator ofert z Twoim cennikiem, logo i zdjęciami", gain: "oferta w kilka minut" },
  { problem: "Te same dane wpisujecie w trzech miejscach", solution: "Integracja programów, dane przechodzą same", gain: "koniec przepisywania i pomyłek" },
  { problem: "Klienci dzwonią zapytać o status", solution: "Portal klienta albo automatyczne wiadomości o postępie", gain: "mniej telefonów, spokojniejszy dzień" },
  { problem: "Faktury i dokumenty przepisywane ręcznie", solution: "AI czyta dokumenty i wpisuje dane do systemu", gain: "godziny tygodniowo mniej pracy" },
  { problem: "Wiedza jest tylko w głowach pracowników", solution: "Asystent AI, który zna Wasze procedury, cenniki i oferty", gain: "nowa osoba szybciej wdrożona" },
];

/** Gotowe pytania w czacie "jak możemy pomóc". */
export const APPS_CHAT_SUGG = [
  "Gubimy zapytania od klientów",
  "Oferty robimy ręcznie, trwa to wieki",
  "Ile to kosztuje i jak szybko?",
  "Czy to zadziała z naszym Excelem?",
];
