import type { Site } from "../types";

/** Trzecia przykładowa strona (zmyślona firma): bordowa, mocno zaokrąglona, nastawiona na mieszkania premium. */
export const DEMO_ATELIER: Site = {
  slug: "atelier-mieszkan",
  industry: "nieruchomosci",
  status: "podglad",
  previewDays: 14,
  price: 1999,
  company: {
    name: "Atelier Mieszkań",
    city: "Warszawa",
    phone: "+48 500 000 002",
    whatsapp: null,
    email: "kontakt@atelier-przyklad.pl",
    address: "ul. Przykładowa 5, 00-001 Warszawa",
    hours: "pon.-sob. 10:00-19:00",
    logoText: "AM",
  },
  theme: {
    primary: "#6d1f3a",
    accent: "#e8b9a6",
    ink: "#221218",
    look: "butikowy",
  },
  highlights: [
    { label: "Specjalizacja", value: "mieszkania premium" },
    { label: "Przed sesją", value: "home staging" },
    { label: "Prezentacje", value: "tylko umówione" },
  ],
  seo: {
    title: "Mieszkania premium Warszawa - sprzedaż i home staging | Atelier Mieszkań",
    description: "Sprzedajemy mieszkania premium w Warszawie. Home staging, sesje zdjęciowe i dyskretna obsługa transakcji.",
  },
  blocks: [
    {
      type: "hero",
      variant: "split",
      eyebrow: "Mieszkania premium w Warszawie",
      title: "Sprzedaż mieszkania, które *zachwyca* od pierwszego zdjęcia",
      lead: "Home staging, sesja zdjęciowa i dyskretna obsługa kupujących. Dbamy o to, żeby Twoje mieszkanie wyróżniało się na tle innych ofert.",
      bullets: ["Home staging przed sesją", "Prezentacje tylko dla sprawdzonych kupujących", "Obsługa od wyceny do notariusza"],
      formTitle: "Umów konsultację",
    },
    {
      type: "uslugi",
      variant: "cards",
      title: "Nasze *usługi*",
      lead: "Każdą sprzedaż prowadzimy jak projekt.",
      items: [
        { title: "Home staging", text: "Aranżacja wnętrza pod zdjęcia i prezentacje." },
        { title: "Sesja i wideo", text: "Zdjęcia, wirtualny spacer i krótki film do ogłoszenia." },
        { title: "Sprzedaż dyskretna", text: "Oferta pokazywana tylko wybranym kupującym." },
      ],
    },
    {
      type: "proces",
      title: "Jak *pracujemy*",
      steps: [
        { title: "Konsultacja", text: "Poznajemy mieszkanie i Twoje oczekiwania." },
        { title: "Przygotowanie", text: "Home staging, sesja i opis oferty." },
        { title: "Prezentacje", text: "Spotkania z wybranymi kupującymi." },
        { title: "Finał", text: "Negocjacje, umowa i akt notarialny." },
      ],
    },
    {
      type: "cta",
      title: "Myślisz o *sprzedaży?*",
      text: "Zostaw numer, porozmawiamy o Twoim mieszkaniu.",
      button: "Proszę o telefon",
    },
    {
      type: "faq",
      title: "Częste *pytania*",
      items: [
        { q: "Czym jest home staging?", a: "To przygotowanie wnętrza do zdjęć i prezentacji: porządek, dodatki i aranżacja, które pomagają kupującym wyobrazić sobie życie w mieszkaniu." },
        { q: "Czy sprzedaż może być dyskretna?", a: "Tak, ofertę możemy pokazywać wyłącznie wybranym kupującym, bez publikacji na portalach." },
      ],
    },
    { type: "blog", title: "Z *bloga*", lead: "Praktycznie o sprzedaży mieszkań." },
    { type: "kontakt", title: "Umów *spotkanie*", lead: "Napisz albo zadzwoń, umówimy spotkanie w dogodnym terminie." },
  ],
};
