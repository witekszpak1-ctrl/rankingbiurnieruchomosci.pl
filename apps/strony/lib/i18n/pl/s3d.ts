/** Teksty podstrony stron 3D (/pl/strony-3d). Polski jest wzorcem, en i de mają te same klucze. */
export const s3d = {
  meta: {
    title: "Strony 3D, które poruszają się z przewijaniem | flyilo",
    /** {from} to cena z lib/strony3d.ts. */
    description: "Strona 3D: film z Twoim produktem przesuwa się razem z przewijaniem. Od {from}. Najpierw ją tworzymy, płacisz dopiero, gdy Ci pasuje. Bez przedpłat i zadatków.",
  },
  hero: {
    eyebrow: "Strony 3D",
    title: ["Strona, która ", "porusza się", " razem z\u00a0przewijaniem."] as const,
    lead: "Najpierw ją tworzymy. Zapłacisz dopiero, gdy będzie Ci pasować.",
    demos: "Zobacz dema",
    checks: ["Bez przedpłat i zadatków", "Bez umów na start", "Płacisz, gdy Ci pasuje"],
    hint: "Przewiń i zobacz, jak to działa",
  },
  scene: {
    alt: "Przykładowa strona 3D lodziarni: kubełek lodów zmienia smak, gdy przewijasz",
    url: "twojafirma.pl",
    layers: ["Film z Twoim produktem", "Nagłówek i tekst", "Jeden przycisk"],
    flavors: [
      ["Pistacja", "z Bronte."],
      ["Wanilia", "bourbon."],
      ["Truskawka", "z pola."],
      ["Gorzka", "czekolada."],
    ],
    button: "Zamów na odbiór",
    end: "Trzy warstwy, jedna strona. Film przesuwa się wtedy, gdy przewijasz.",
  },
  stats: [
    { value: "0 zł", label: "przedpłat i zadatków" },
    { value: "0", label: "umów na start" },
    { value: "od {from}", label: "cena podana przed startem" },
  ],
  what: {
    eyebrow: "W skrócie",
    title: "Czym jest strona 3D",
    text: [
      "Strona 3D to strona, na której film z Twoim produktem przesuwa się razem z przewijaniem, a niżej jest zwykła strona z jednym przyciskiem działania.",
      "Robimy ją dla firm, które sprzedają coś, co warto pokazać. Strona 3D kosztuje od {from}. Bez przedpłaty: płacisz dopiero, gdy gotowa strona Ci pasuje.",
    ],
  },
  demos: {
    eyebrow: "Dema",
    title: "Zobacz, jak to wygląda na żywo",
    text: "Każde demo otwierasz jednym kliknięciem. Różne branże, ta sama zasada: strona reaguje na przewijanie.",
    tag: "strona pokazowa",
    open: "Otwórz demo",
    items: [
      {
        key: "pizzeria",
        name: "Pizzeria",
        text: "Pizza obraca się i zmienia w kolejne, składniki krążą wokół, a piec nagrzewa się, gdy przewijasz.",
        href: "/demo/pizzeria",
        img: "/landing/s3d/demo-pizzeria-1280.webp",
        alt: "Strona pokazowa pizzerii: pizza margherita widziana z góry na czarnym tle",
      },
      {
        key: "lody",
        name: "Lodziarnia",
        text: "Cztery smaki. Kubełek zmienia smak i kolor całej strony, gdy przewijasz.",
        href: "https://witekcrm.com/demo/lody",
        img: "/landing/s3d/demo-lody-1280.webp",
        alt: "Strona pokazowa lodziarni: kubełek lodów truskawkowych na czerwonym tle",
      },
    ],
  },
  steps: {
    eyebrow: "Jak powstaje strona 3D",
    title: "Od opisu do gotowej strony w czterech krokach",
    items: [
      { title: "Opisujesz firmę i produkt", text: "Piszesz, co sprzedajesz i co ma zrobić odwiedzający. Podajemy cenę i termin." },
      { title: "Wybierasz kadry", text: "Pokazujemy kilka obrazów sceny z Twoim produktem. Wybierasz ten, który Ci się podoba." },
      { title: "Tworzymy film i stronę", text: "Z wybranych kadrów powstaje film, a wokół niego strona: tekst, zdjęcia i jeden przycisk." },
      { title: "Oglądasz i decydujesz", text: "Dostajesz link do gotowej strony. Pasuje - płacisz. Nie pasuje - nic nie płacisz." },
    ],
  },
  price: {
    eyebrow: "Cena i obietnica",
    title: "Strona 3D od {from}",
    text: "Dokładną cenę i termin podajemy przed startem prac. Bez przedpłat, zadatków i umów na start.",
    promise: "Płacisz dopiero, gdy gotowa strona Ci pasuje. Jeśli nie pasuje, nic nie płacisz.",
  },
  form: {
    eyebrow: "Opisz, czego potrzebujesz",
    title: "Napisz, co chcesz pokazać",
    text: "Wystarczy kilka zdań o firmie i produkcie. Odezwiemy się z ceną i terminem.",
  },
};
