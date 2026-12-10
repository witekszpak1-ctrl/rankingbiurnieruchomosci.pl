/**
 * Pakiety aplikacji flyilo (decyzja Witka 10.12.2026). Sztuczna inteligencja, CRM, panel i zarządzanie stroną są w każdej
 * aplikacji, więc pakiety różnią się liczbą dedykowanych modułów, ich zaawansowaniem i zakresem automatyzacji.
 * Kwoty biorą się z progów w lib/aplikacje.ts (APPS_PRICES), raty liczy appsMonthly() z lib/oferta.ts.
 * amount: null = powyżej najwyższego progu, wycena indywidualna. cta: "form" = opis potrzeby, "talk" = rozmowa o projekcie.
 */
import { APPS_PRICES } from "./aplikacje";

const AMOUNTS = APPS_PRICES.map((p) => Number(p.price.replace(/\D/g, "")));

export type AppsPackage = {
  key: "start" | "pro" | "advanced" | "enterprise";
  name: string;
  amount: number | null;
  lead: string;
  points: string[];
  forWho: string;
  cta: "form" | "talk";
  hot?: boolean;
};

export const APPS_PACKAGES: AppsPackage[] = [
  {
    key: "start",
    name: "Business Start",
    amount: AMOUNTS[0],
    lead: "Aplikacja usprawniająca codzienną pracę Twojej firmy.",
    points: ["Kompletna baza systemu", "Wbudowana sztuczna inteligencja", "1-2 dedykowane moduły", "Podstawowe automatyzacje", "Podstawowe integracje"],
    forWho: "Dla małych firm i przedsiębiorców.",
    cta: "form",
  },
  {
    key: "pro",
    name: "Business Pro",
    amount: AMOUNTS[1],
    lead: "Kompleksowe narzędzie do zarządzania Twoim biznesem.",
    points: ["Kompletna baza systemu", "Wbudowana sztuczna inteligencja", "3-5 dedykowanych modułów", "Rozbudowane automatyzacje", "Integracje z zewnętrznymi systemami"],
    forWho: "Dla rozwijających się firm i zespołów.",
    cta: "form",
    hot: true,
  },
  {
    key: "advanced",
    name: "Business Advanced",
    amount: AMOUNTS[2],
    lead: "Zaawansowany system zarządzania procesami w całej firmie.",
    points: ["Kompletna baza systemu", "Wbudowana sztuczna inteligencja", "6-10 dedykowanych modułów", "Wielopoziomowe automatyzacje", "Zaawansowane integracje"],
    forWho: "Dla firm o rozbudowanych procesach biznesowych.",
    cta: "form",
  },
  {
    key: "enterprise",
    name: "Enterprise & SaaS",
    amount: null,
    lead: "Rozbudowane systemy i produkty cyfrowe tworzone od podstaw.",
    points: ["Indywidualna architektura systemu", "Zaawansowane rozwiązania AI", "Platformy SaaS i marketplace", "Systemy subskrypcji i płatności", "Obsługa wielu firm i organizacji"],
    forWho: "Dla większych przedsiębiorstw i twórców produktów cyfrowych.",
    cta: "talk",
  },
];

/** Najwyższy próg: od niego zaczyna się wycena indywidualna. */
export const APPS_TOP_AMOUNT = AMOUNTS[AMOUNTS.length - 1];

/** Zdania wspólne cennika pakietów. {n} = liczba rat, {m} = kwota raty, {c} = najwyższy próg. */
export const APPS_PACKAGES_TEXT = {
  monthly: "lub {n} rat po {m}",
  /** Cena pakietu bez kwoty (Enterprise & SaaS), decyzja Witka 10.12.2026. */
  agreed: "Do uzgodnienia",
  custom: "Wycena indywidualna",
  talk: "Porozmawiajmy o projekcie",
  promise: "0 zł z góry. Płacisz dopiero po akceptacji gotowego rozwiązania.",
};
