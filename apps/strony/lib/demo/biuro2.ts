import type { Site } from "../types";

/** Druga przykładowa strona (zmyślona firma): zielono-złota, nagłówek wyśrodkowany, usługi jako lista. */
export const DEMO_ZIELONY: Site = {
  slug: "zielony-dom",
  industry: "nieruchomosci",
  status: "podglad",
  previewDays: 14,
  price: 1999,
  company: {
    name: "Zielony Dom Nieruchomości",
    city: "Gdańsk",
    phone: "+48 500 000 001",
    whatsapp: "48500000001",
    email: "biuro@zielony-dom-przyklad.pl",
    address: "ul. Przykładowa 12, 80-001 Gdańsk",
    hours: "pon.-pt. 9:00-17:00",
    logoText: "ZD",
  },
  theme: {
    primary: "#1f5f4a",
    accent: "#f2c14e",
    ink: "#10201a",
    look: "nowoczesny",
  },
  highlights: [
    { label: "Obszar", value: "Gdańsk i Trójmiasto" },
    { label: "Wycena", value: "po oględzinach" },
    { label: "Kontakt", value: "telefon i WhatsApp" },
  ],
  seo: {
    title: "Biuro nieruchomości Gdańsk - domy i mieszkania w Trójmieście | Zielony Dom",
    description: "Sprzedaż i wynajem mieszkań oraz domów w Gdańsku i okolicach. Wycena, przygotowanie oferty i pomoc przy formalnościach.",
  },
  blocks: [
    {
      type: "hero",
      variant: "centered",
      eyebrow: "Nieruchomości w Trójmieście",
      title: "Dom nad morzem? *Sprzedamy go* albo znajdziemy",
      lead: "Prowadzimy sprzedaż i wynajem w Gdańsku i okolicach. Jeden opiekun od pierwszej rozmowy do przekazania kluczy.",
      bullets: ["Wycena zaraz po oględzinach", "Oferta na najważniejszych portalach", "Pomoc w formalnościach"],
      formTitle: "Zamów rozmowę z agentem",
    },
    {
      type: "uslugi",
      variant: "list",
      title: "Czym się *zajmujemy*",
      lead: "Specjalizujemy się w domach i mieszkaniach z rynku wtórnego.",
      items: [
        { title: "Sprzedaż domów", text: "Od wyceny po akt notarialny, z prezentacjami w weekendy." },
        { title: "Sprzedaż mieszkań", text: "Zdjęcia, opis, publikacja i negocjacje z kupującymi." },
        { title: "Wynajem długoterminowy", text: "Weryfikacja najemców i umowa najmu okazjonalnego." },
        { title: "Poszukiwanie nieruchomości", text: "Szukamy pod Twoje kryteria i sprawdzamy stan prawny." },
      ],
    },
    {
      type: "oferty",
      title: "Nasze *oferty*",
      lead: "Na prawdziwej stronie w tym miejscu pojawią się aktualne oferty biura.",
      sample: true,
      items: [
        { title: "Dom szeregowy z ogródkiem", place: "Gdańsk, Osowa", area: "120 m²", price: "do ustalenia", tag: "Sprzedaż" },
        { title: "Mieszkanie z widokiem na zatokę", place: "Gdańsk, Przymorze", area: "62 m²", price: "do ustalenia", tag: "Sprzedaż" },
        { title: "Kawalerka przy SKM", place: "Gdańsk, Wrzeszcz", area: "27 m²", price: "do ustalenia", tag: "Wynajem" },
      ],
    },
    {
      type: "onas",
      title: "Dlaczego *my*",
      paragraphs: ["Zielony Dom to przykładowa firma. Na prawdziwej stronie w tym miejscu znajdzie się historia biura klienta, jego zespół i to, co go wyróżnia."],
      points: ["Znamy dzielnice Trójmiasta", "Jasne zasady współpracy", "Raport z każdej prezentacji"],
    },
    {
      type: "cta",
      title: "Sprawdź, ile jest wart *Twój dom*",
      text: "Zostaw numer, oddzwonimy i umówimy oględziny.",
      button: "Oddzwońcie do mnie",
    },
    {
      type: "faq",
      title: "Pytania *klientów*",
      items: [
        { q: "Czy wycena jest bezpłatna?", a: "Tak, oględziny i wycena są bezpłatne i bez zobowiązań." },
        { q: "Na jakich portalach publikujecie oferty?", a: "Na najważniejszych portalach ogłoszeniowych i na naszej stronie." },
        { q: "Czy pomagacie przy kredycie?", a: "Tak, współpracujemy z doradcami kredytowymi." },
      ],
    },
    { type: "blog", title: "Poradnik", lead: "Wskazówki dla sprzedających i kupujących." },
    { type: "kontakt", title: "*Porozmawiajmy*", lead: "Zadzwoń albo zostaw wiadomość, odpowiemy w godzinach pracy." },
  ],
};
