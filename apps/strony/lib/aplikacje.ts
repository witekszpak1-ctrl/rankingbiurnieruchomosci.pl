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
