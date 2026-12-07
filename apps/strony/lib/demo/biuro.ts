import type { Site } from "../types";

/**
 * Przykładowa strona zmyślonego biura nieruchomości, do podglądu bloków i panelu. Prawdziwe strony powstaną z treści
 * klienta (generowanie przez API); tu nie ma żadnych prawdziwych danych firmy. Oferty są oznaczone jako przykładowe.
 */
export const DEMO_BIURO: Site = {
  slug: "demo",
  industry: "nieruchomosci",
  status: "podglad",
  previewDays: 14,
  price: 1999,
  company: {
    name: "Demo Nieruchomości",
    city: "Kraków",
    phone: "+48 500 000 000",
    whatsapp: "48500000000",
    email: "kontakt@demo-nieruchomosci.pl",
    address: "ul. Przykładowa 1, 30-001 Kraków",
    hours: "pon.-pt. 9:00-18:00, sob. 10:00-14:00",
    logoText: "DN",
  },
  theme: {
    primary: "#0f3d5e",
    accent: "#e39b2d",
    ink: "#14202b",
    look: "elegancki",
  },
  highlights: [
    { label: "Wycena", value: "bezpłatna" },
    { label: "Obszar", value: "Kraków i okolice" },
    { label: "Opiekun", value: "jeden na całą sprzedaż" },
  ],
  seo: {
    title: "Biuro nieruchomości Kraków - sprzedaż, wynajem, wycena | Demo Nieruchomości",
    description: "Sprzedajemy i wynajmujemy mieszkania i domy w Krakowie. Bezpłatna wycena, profesjonalne zdjęcia, pomoc przy dokumentach i u notariusza.",
  },
  blocks: [
    {
      type: "hero",
      variant: "split",
      eyebrow: "Biuro nieruchomości w Krakowie",
      title: "Sprzedamy Twoje mieszkanie *sprawnie i bez stresu*",
      lead: "Wycenimy nieruchomość, przygotujemy ją do sprzedaży, znajdziemy sprawdzonego kupującego i przeprowadzimy Cię przez formalności aż do aktu notarialnego.",
      bullets: ["Bezpłatna wycena i plan sprzedaży", "Profesjonalne zdjęcia i opis oferty", "Pomoc przy dokumentach i u notariusza"],
      formTitle: "Umów bezpłatną wycenę",
    },
    {
      type: "uslugi",
      variant: "cards",
      title: "W czym *pomagamy*",
      lead: "Prowadzimy całą transakcję albo pomagamy w jednym konkretnym kroku.",
      items: [
        { title: "Sprzedaż mieszkań i domów", text: "Wycena, przygotowanie oferty, prezentacje, negocjacje i obsługa transakcji." },
        { title: "Wynajem", text: "Znalezienie najemcy, weryfikacja, umowa najmu i protokół zdawczo-odbiorczy." },
        { title: "Wycena nieruchomości", text: "Cena oparta na transakcjach z okolicy, a nie na ogłoszeniach." },
        { title: "Zakup z pomocą agenta", text: "Szukamy ofert pod Twoje kryteria i sprawdzamy stan prawny przed zakupem." },
        { title: "Pomoc w kredycie", text: "Współpracujemy z doradcami kredytowymi, którzy porównają oferty banków." },
        { title: "Dokumenty i notariusz", text: "Kompletujemy zaświadczenia i umawiamy termin aktu notarialnego." },
      ],
    },
    {
      type: "oferty",
      title: "Wybrane *oferty*",
      lead: "Na prawdziwej stronie w tym miejscu pojawią się aktualne oferty biura.",
      sample: true,
      items: [
        { title: "Mieszkanie 2-pokojowe z balkonem", place: "Kraków, Podgórze", area: "48 m²", price: "do ustalenia", tag: "Sprzedaż" },
        { title: "Dom z ogrodem", place: "Kraków, Wola Justowska", area: "160 m²", price: "do ustalenia", tag: "Sprzedaż" },
        { title: "Kawalerka blisko centrum", place: "Kraków, Grzegórzki", area: "29 m²", price: "do ustalenia", tag: "Wynajem" },
      ],
    },
    {
      type: "proces",
      title: "Jak wygląda *sprzedaż* z nami",
      steps: [
        { title: "Rozmowa i wycena", text: "Oglądamy nieruchomość i ustalamy cenę na podstawie transakcji w okolicy." },
        { title: "Przygotowanie oferty", text: "Zdjęcia, opis, plan mieszkania i publikacja na portalach." },
        { title: "Prezentacje i negocjacje", text: "Pokazujemy mieszkanie zweryfikowanym kupującym i negocjujemy warunki." },
        { title: "Formalności", text: "Dokumenty, umowa przedwstępna i akt notarialny." },
      ],
    },
    {
      type: "onas",
      title: "O nas",
      paragraphs: [
        "Demo Nieruchomości to przykładowe biuro z Krakowa. Na prawdziwej stronie w tym miejscu znajdzie się historia firmy klienta, jego zespół i to, co go wyróżnia.",
        "Treści bierzemy z obecnej strony klienta i układamy je tak, żeby odwiedzający szybko zrozumiał, czym zajmuje się firma, i chciał się z nią skontaktować.",
      ],
      points: ["Jeden opiekun od początku do końca", "Jasna umowa i przejrzyste koszty", "Stały kontakt i raporty z postępów"],
    },
    {
      type: "cta",
      title: "Ile jest warte *Twoje mieszkanie?*",
      text: "Zostaw numer telefonu, oddzwonimy i umówimy bezpłatną wycenę.",
      button: "Zamów bezpłatną wycenę",
    },
    {
      type: "faq",
      title: "Najczęstsze *pytania*",
      items: [
        { q: "Ile kosztuje współpraca z biurem?", a: "Wynagrodzenie ustalamy w umowie pośrednictwa przed rozpoczęciem pracy. Zależy od rodzaju umowy i zakresu usług." },
        { q: "Czy wycena jest płatna?", a: "Nie. Wycenę i rozmowę o planie sprzedaży robimy bezpłatnie i bez zobowiązań." },
        { q: "Jakie dokumenty są potrzebne do sprzedaży?", a: "Najczęściej numer księgi wieczystej, dokument nabycia, zaświadczenia o braku zaległości i osób zameldowanych oraz świadectwo charakterystyki energetycznej. Pomagamy je zebrać." },
        { q: "Ile trwa sprzedaż mieszkania?", a: "To zależy od lokalizacji, stanu i ceny. Podczas wyceny powiemy, czego realnie się spodziewać." },
        { q: "Czy pomagacie przy zakupie?", a: "Tak. Szukamy ofert pod Twoje kryteria, sprawdzamy stan prawny i towarzyszymy przy negocjacjach." },
      ],
    },
    { type: "blog", title: "*Poradnik* dla sprzedających", lead: "Praktyczne wskazówki dla sprzedających i kupujących." },
    { type: "kontakt", title: "Napisz *do nas.*", lead: "Zadzwoń, napisz na WhatsAppie albo zostaw wiadomość. Odpowiadamy w godzinach pracy biura." },
  ],
};
