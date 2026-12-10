/** Teksty strony głównej (/pl). Kwoty i nazwy pakietów nie są tu wpisane: bierze je lib/oferta.ts z plików lib/. */
export const home = {
  meta: {
    title: "flyilo - aplikacje dla firm i strony 3D. Płacisz, gdy Ci pasuje",
    description: "Budujemy aplikacje dla firm, strony 3D i strony z panelem. Najpierw tworzymy, potem decydujesz, czy kupujesz. Bez przedpłat, zadatków i umów na start.",
  },
  hero: {
    eyebrow: "Aplikacje i strony dla firm",
    /** Fragment w *gwiazdkach* dostaje limonkowe podświetlenie. */
    title: "Najpierw tworzymy. Potem decydujesz, *czy kupujesz.*",
    lead: "Budujemy aplikacje dla firm i strony 3D. Zapłacisz dopiero, gdy efekt będzie Ci pasować.",
    second: "Zobacz realizacje",
    checks: ["Bez przedpłat i zadatków", "Bez umów na start", "Płacisz, gdy Ci pasuje"],
    shotAlt: "System sprzedaży zbudowany przez flyilo: zapytania klientów na tablicy etapów sprzedaży",
    shotHost: "crm.twojafirma.pl",
  },
  stats: [
    { value: "0 zł", label: "przedpłat i zadatków" },
    { value: "0", label: "umów na start" },
    /** {from} i {to}: najniższy i najwyższy próg ceny aplikacji w tysiącach złotych (z lib/). */
    { value: "{from}-{to} tys. zł", label: "cena podana przed startem" },
  ],
  /** Krótka odpowiedź zwykłym tekstem: czytają ją wyszukiwarki i asystenci AI. {apps} i {site} to ceny z lib/. */
  answer:
    "flyilo buduje aplikacje dla firm, strony 3D i strony z panelem dla małych i średnich firm w Polsce. Aplikacje kosztują od {apps}, strona z panelem od {site}. Nie bierzemy przedpłat: płacisz dopiero po akceptacji gotowej pracy.",
  products: {
    eyebrow: "Co robimy",
    title: "Trzy drogi. Jedna zasada: płacisz po akceptacji.",
    from: "od",
    askPrice: "Cenę podajemy po rozmowie",
    more: "Zobacz szczegóły",
    apps: {
      name: "Aplikacje dla firm",
      text: "Systemy i narzędzia składane z gotowych modułów: obsługa klientów i sprzedaży, oferty, zapytania, raporty.",
      alt: "Pulpit systemu sprzedaży: zapytania, zadania i kalendarz na jednym ekranie",
    },
    s3d: {
      name: "Strony 3D",
      text: "Strona, która porusza się razem z przewijaniem i zostaje w pamięci.",
      alt: "Strona pokazowa lodziarni: kubełek lodów pistacjowych na ciemnozielonym tle",
    },
    sites: {
      name: "Strona z panelem",
      text: "Strona firmowa z panelem do zgłoszeń, blogiem i rozmową na stronie. Gotowa {ready} po darmowej analizie obecnej strony.",
      alt: "Przykładowa strona firmy z formularzem zgłoszenia",
    },
  },
  work: {
    eyebrow: "Realizacje",
    title: "Prawdziwe systemy i strony, nie slajdy.",
    text: "Tego używamy sami i to zbudowaliśmy dla działających firm. Zrzuty systemów pokazują dane przykładowe.",
    visit: "Otwórz stronę",
    crm: { name: "System sprzedaży", text: "Zapytania, zadania, kalendarz, mailing, reklamy i raporty w jednym miejscu. Używamy go codziennie." },
    offer: { name: "Generator ofert", text: "Klient dostaje link do strony oferty, wybiera wariant i akceptuje ją jednym kliknięciem." },
    s3d: { name: "Lodziarnia Lento", text: "Strona 3D: kubełek lodów zmienia smak i kolor tła razem z przewijaniem." },
    kinds: { app: "Aplikacja", site: "Strona", s3d: "Strona 3D" },
  },
  steps: {
    eyebrow: "Jak to działa",
    title: "Cztery kroki. Płatność jest ostatnim.",
    items: [
      { title: "Opisz, czego potrzebujesz", text: "Własnymi słowami, bez specyfikacji. Wystarczy kilka zdań w formularzu." },
      { title: "Dopytamy i podamy cenę", text: "Odezwiemy się, żeby zrozumieć, jak pracujesz. Cenę i termin znasz, zanim zaczniemy." },
      { title: "Zrobimy pierwszą wersję", text: "Pokażemy Ci działający efekt, nie slajdy. Poprawiamy według Twoich uwag." },
      { title: "Zapłać, gdy pasuje", text: "Płacisz dopiero za gotową pracę. Jeśli Ci nie odpowiada, nic nie płacisz." },
    ],
  },
  pricing: {
    eyebrow: "Cennik",
    title: "Płacisz za gotową aplikację, nie za obietnicę.",
    text: "Aplikacje kosztują od {a} do {c}. Dokładną cenę znasz, zanim zaczniemy pracę.",
    monthly: "albo {n} opłat po {m}",
    above: "Powyżej {c} wycena indywidualna po rozmowie. Płacisz jednorazowo albo w {n} miesięcznych opłatach, zawsze dopiero po akceptacji gotowej pracy.",
    other: "Strony",
    or: "albo",
    site: "{price} albo {n} x {monthly}",
    sitePro: "Z automatyzacjami: {price} albo {n} x {monthly}",
    details: "Szczegóły",
  },
  ask: {
    eyebrow: "Zacznij tutaj",
    title: "Opisz, czego potrzebujesz.",
    text: "Kilka zdań wystarczy. Dopytamy o szczegóły i podamy cenę, zanim zaczniemy pracę. Wysłanie opisu do niczego nie zobowiązuje.",
    chatTitle: "Wolisz najpierw porozmawiać?",
    chatText: "Asystent na stronie aplikacji odpowie od razu i pomoże nazwać problem, który chcesz rozwiązać.",
    chatBtn: "Porozmawiaj z asystentem",
  },
  faq: {
    eyebrow: "Pytania",
    title: "Najczęstsze pytania.",
  },
};
