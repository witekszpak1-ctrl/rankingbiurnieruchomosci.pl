/**
 * Teksty podstrony aplikacji (/pl/aplikacje): nagłówki sekcji i nowe zdania. Treści przeniesione bez zmian ze starej
 * strony (przykłady, moduły, pytania, opisy zrzutów) są w lib/aplikacje.ts, a zdania z kwotami w lib/aplikacje-nowe.ts.
 */
export const apps = {
  hero: { second: "Zobacz przykłady" },
  crm: {
    eyebrow: "Realizacja: system sprzedaży",
    title: "Tak wygląda system, *który zbudowaliśmy*",
    text: "Nasz własny system sprzedaży. Używamy go codziennie: zapytania, zadania, kalendarz, mailing, reklamy i raporty w jednym miejscu. Każdy z tych modułów może być w Twojej aplikacji.",
  },
  help: { more: "Zobacz {n} problemów firm z rozwiązaniami i źródłami" },
  ideas: {
    eyebrow: "Przykłady",
    title: "Aplikacje, które *odciążą Twoją firmę*",
    text: "Kilka przykładów. Jeśli Twojego pomysłu tu nie ma, opisz go: robimy każdą aplikację na zamówienie.",
    moreTitle: "Masz inny pomysł?",
    moreText: "Opisz go własnymi słowami, a powiemy, jak go zrobimy i ile to będzie kosztować.",
  },
  modules: {
    eyebrow: "Moduły",
    title: "Co może mieć *Twoja aplikacja*",
    text: "Wszystko to działa już w naszych systemach. Wybierasz to, czego potrzebujesz, a my dopasowujemy to do Twojej firmy.",
  },
  vs: { eyebrow: "Dlaczego taniej", title: "Ta sama aplikacja. *Za ułamek ceny.*" },
  steps: { eyebrow: "Jak to działa", title: "Od pomysłu *do działającej aplikacji*", text: "Cztery kroki. Ryzyko jest po naszej stronie, nie po Twojej." },
  faq: { eyebrow: "Pytania", title: "Najczęstsze pytania" },
  ask: {
    eyebrow: "Niczym nie ryzykujesz",
    title: "Powiedz nam, czego potrzebujesz",
    text: "Zaznacz kilka odpowiedzi, to zajmie minutę. Dopytamy o szczegóły i podamy cenę. Zapłacisz dopiero, gdy aplikacja będzie Ci pasować.",
    carry: "Dołączymy Twoją rozmowę z asystentem, żeby nie trzeba było pisać tego samego drugi raz.",
  },
};
