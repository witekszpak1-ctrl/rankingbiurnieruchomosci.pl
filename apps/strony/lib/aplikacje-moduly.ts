/**
 * Podstrona aplikacji: co jest w standardzie, katalog dodatkowych modułów i konfigurator (decyzja Witka 10.12.2026).
 * Teksty słowo w słowo od Witka. Pakiety i ceny są w lib/pakiety.ts, tutaj tylko dobór pakietu do zaznaczonych modułów.
 */

/** Główne hasło sprzedażowe modelu "baza w cenie + moduły do wyboru". */
export const APPS_SLOGAN = {
  title: "Twoja firma jest wyjątkowa. *Dlaczego miałaby korzystać z takiego samego oprogramowania jak wszyscy?*",
  text: "Wybierz funkcje, których potrzebujesz. Zbudujemy Twój własny system biznesowy z wbudowaną sztuczną inteligencją. Bez zaliczki. Płacisz dopiero, gdy zaakceptujesz efekt.",
};

export const APPS_STANDARD = {
  title: "Co zawiera każda aplikacja w standardzie?",
  text: "Niezależnie od wybranego pakietu.",
  items: [
    { key: "dashboard", title: "Dashboard", text: "Centrum zarządzania Twoją firmą." },
    { key: "ai", title: "Sztuczna inteligencja", text: "AI wspierająca codzienną pracę." },
    { key: "crm", title: "CRM", text: "Klienci, kontakty i historia komunikacji." },
    { key: "www", title: "Integracja ze stroną WWW", text: "Publikowanie treści bezpośrednio z aplikacji." },
    { key: "oferty", title: "Zarządzanie ofertami", text: "Dodawanie, edytowanie i publikowanie ofert." },
    { key: "blog", title: "Blog i generator treści AI", text: "Tworzenie artykułów i publikowanie ich na stronie." },
    { key: "statystyki", title: "Statystyki", text: "Raporty i najważniejsze dane biznesowe." },
    { key: "uzytkownicy", title: "Użytkownicy i uprawnienia", text: "Zarządzanie dostępem pracowników." },
    { key: "powiadomienia", title: "Powiadomienia", text: "Alerty i przypomnienia o zadaniach." },
    { key: "mobilny", title: "Dostęp mobilny", text: "Praca na komputerze, tablecie i telefonie." },
  ],
};

export const APPS_CATALOG = {
  eyebrow: "Moduły",
  title: "Katalog *dodatkowych modułów*",
  text: "Wybierasz funkcje, których potrzebujesz. Nie musisz kupować całego systemu z niepotrzebnymi narzędziami.",
  cols: { name: "Moduł", what: "Co robi" },
  groups: [
    {
      title: "Sprzedaż i obsługa klienta",
      items: [
        ["Generator ofert AI", "Tworzy i wysyła spersonalizowane oferty."],
        ["Kalkulator wycen", "Automatycznie wylicza ceny usług i produktów."],
        ["Portal klienta", "Klient widzi oferty, dokumenty, płatności i postępy."],
        ["Lejek sprzedażowy", "Zarządza etapami sprzedaży i kontaktami."],
        ["Automatyczny follow-up", "Przypomina klientom o ofertach i decyzjach."],
        ["System rezerwacji", "Obsługuje terminy, wizyty i dostępność."],
      ],
    },
    {
      title: "Sztuczna inteligencja",
      items: [
        ["Asystent AI firmy", "Odpowiada na pytania na podstawie firmowej wiedzy."],
        ["Asystent wiadomości", "Obsługuje wiadomości i przygotowuje odpowiedzi."],
        ["Chatbot sprzedażowy", "Rozmawia z klientami na stronie internetowej."],
        ["Asystent telefoniczny AI", "Obsługuje połączenia głosowe."],
        ["Analiza dokumentów AI", "Odczytuje faktury, umowy i inne dokumenty."],
        ["Generator dokumentów", "Tworzy umowy, raporty i pisma."],
      ],
    },
    {
      title: "Marketing",
      items: [
        ["Social Media Manager", "Tworzy i planuje publikacje."],
        ["Generator grafik AI", "Przygotowuje grafiki reklamowe i produktowe."],
        ["Generator wideo AI", "Tworzy materiały reklamowe."],
        ["E-mail marketing", "Obsługuje kampanie i automatyczne wiadomości."],
        ["Monitoring konkurencji", "Analizuje konkurencyjne firmy i ich oferty."],
        ["Monitoring Google i AI", "Sprawdza widoczność firmy w wyszukiwarkach i chatbotach."],
      ],
    },
    {
      title: "Zarządzanie firmą",
      items: [
        ["Zarządzanie pracownikami", "Przydziela zadania i monitoruje ich realizację."],
        ["Zarządzanie projektami", "Harmonogramy, zadania, terminy i postępy."],
        ["Obieg dokumentów", "Porządkuje dokumenty i procesy akceptacji."],
        ["Finanse i płatności", "Kontroluje przychody, koszty i należności."],
        ["Magazyn", "Zarządza produktami i stanami magazynowymi."],
        ["Obsługa reklamacji", "Rejestruje zgłoszenia i nadzoruje ich realizację."],
      ],
    },
    {
      title: "Integracje i automatyzacje",
      items: [
        ["WhatsApp", "Integracja komunikacji z systemem."],
        ["Messenger i Instagram", "Obsługa wiadomości i komentarzy."],
        ["Integracja poczty", "Zarządzanie korespondencją z poziomu aplikacji."],
        ["Integracja kalendarza", "Synchronizacja spotkań i terminów."],
        ["Integracje księgowe", "Wymiana danych z programami księgowymi."],
        ["Integracje API", "Połączenie z innymi systemami biznesowymi."],
      ],
    },
  ] as { title: string; items: [string, string][] }[],
};

export type ModuleSize = "maly" | "sredni" | "duzy" | "indywidualny";
export type PackageKey = "start" | "pro" | "advanced" | "enterprise";

/** Etykieta wielkości modułu, którą widzi klient. */
export const SIZE_LABEL: Record<ModuleSize, string> = { maly: "Mały", sredni: "Średni", duzy: "Duży", indywidualny: "Indywidualny" };

/** Wewnętrzne punkty pracy. Klient ich nie widzi, służą tylko do doboru pakietu. */
const SIZE_POINTS: Record<ModuleSize, number> = { maly: 1, sredni: 2, duzy: 3, indywidualny: Infinity };

/** Ile punktów mieści pakiet (Start 3 moduły, Pro 4-6, Advanced 7-12). Powyżej najwyższego progu wycena indywidualna. */
const PACKAGE_LIMIT: [PackageKey, number][] = [
  ["start", 3],
  ["pro", 6],
  ["advanced", 12],
];

/** Branże do wyboru na początku konfiguratora. suggest = moduły, które oznaczamy jako polecane (nic nie zaznaczamy za klienta). */
export const CONFIG_INDUSTRIES: { key: string; name: string; suggest: string[] }[] = [
  { key: "nieruchomosci", name: "Nieruchomości", suggest: ["oferty-ai", "follow-up", "portal"] },
  { key: "budownictwo", name: "Budownictwo i remonty", suggest: ["kalkulator", "oferty-ai", "projekty"] },
  { key: "gastronomia", name: "Gastronomia i catering", suggest: ["rezerwacje", "kalkulator", "social"] },
  { key: "uslugi", name: "Usługi dla klientów", suggest: ["rezerwacje", "follow-up", "social"] },
  { key: "handel", name: "Handel i e-commerce", suggest: ["faktury", "social", "follow-up"] },
  { key: "inna", name: "Inna", suggest: [] },
];

export const CONFIG_MODULES: { key: string; name: string; size: ModuleSize }[] = [
  { key: "oferty-ai", name: "Generator ofert AI", size: "maly" },
  { key: "kalkulator", name: "Kalkulator wycen", size: "maly" },
  { key: "follow-up", name: "Automatyczny follow-up", size: "maly" },
  { key: "rezerwacje", name: "System rezerwacji", size: "sredni" },
  { key: "portal", name: "Portal klienta", size: "sredni" },
  { key: "asystent-dokumenty", name: "Asystent AI na dokumentach", size: "sredni" },
  { key: "faktury", name: "Analiza faktur i dokumentów", size: "sredni" },
  { key: "social", name: "Social Media Manager", size: "sredni" },
  { key: "pracownicy", name: "Zarządzanie pracownikami", size: "sredni" },
  { key: "projekty", name: "Zarządzanie projektami", size: "duzy" },
  { key: "telefon-ai", name: "Asystent telefoniczny AI", size: "duzy" },
  { key: "automatyzacja", name: "Zaawansowana automatyzacja firmy", size: "duzy" },
  { key: "saas", name: "Platforma SaaS", size: "indywidualny" },
];

export const APPS_CONFIG = {
  eyebrow: "Konfigurator",
  title: "Zbuduj swoją aplikację",
  text: "Podstawowy system jest zawsze w cenie. Wybierz dodatkowe funkcje dla Twojej firmy.",
  base: { title: "Kompletna baza biznesowa", text: "CRM, dashboard, AI, blog, oferty, użytkownicy i integracja WWW.", tag: "W cenie" },
  steps: { industry: "Twoja branża", modules: "Dodatkowe moduły", contact: "Gdzie wysłać konfigurację?" },
  otherIndustry: "Jaka to branża?",
  suggested: "Polecane",
  suggestedNote: "Moduły oznaczone jako polecane najczęściej przydają się w Twojej branży. Wybór należy do Ciebie.",
  noDeposit: "0 zł zaliczki",
  submit: "Przygotuj moją konfigurację",
  note: "Przykładowy konfigurator. Ostateczna cena zależy od zakresu i złożoności modułów.",
  more: "Coś jeszcze? Opisz własnymi słowami",
  error: "Podaj imię i poprawny adres e-mail.",
};

/** Pakiet dla zaznaczonych modułów: suma punktów mieści się w progu pakietu, inaczej wycena indywidualna. */
export function pickPackage(keys: readonly string[]): PackageKey {
  const points = CONFIG_MODULES.filter((m) => keys.includes(m.key)).reduce((sum, m) => sum + SIZE_POINTS[m.size], 0);
  return PACKAGE_LIMIT.find(([, limit]) => points <= limit)?.[0] ?? "enterprise";
}

/** "Wybrano 2 moduły dodatkowe" z polską odmianą. */
export function chosenLabel(n: number): string {
  const few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14);
  if (n === 1) return "Wybrano 1 moduł dodatkowy";
  return `Wybrano ${n} ${few ? "moduły dodatkowe" : "modułów dodatkowych"}`;
}

/** Zapis konfiguracji do treści zapytania (branża i moduły tylko z naszych list, własna nazwa branży już oczyszczona przez trasę). */
export function configText(keys: readonly string[], packageName: (key: PackageKey) => string, industryKey = "", otherIndustry = ""): string {
  const chosen = CONFIG_MODULES.filter((m) => keys.includes(m.key));
  const list = chosen.length ? chosen.map((m) => `- ${m.name} (${SIZE_LABEL[m.size].toLowerCase()})`).join("\n") : "- sama baza, bez dodatkowych modułów";
  const industry = CONFIG_INDUSTRIES.find((i) => i.key === industryKey);
  const industryLine = industry ? `Branża: ${industry.key === "inna" && otherIndustry ? `inna (${otherIndustry})` : industry.name}\n` : "";
  return `Konfigurator aplikacji\n${industryLine}Pakiet z konfiguratora: ${packageName(pickPackage(keys))}\nModuły:\n${list}`;
}
