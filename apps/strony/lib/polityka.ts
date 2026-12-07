import { BRAND } from "./landing";
import { OPERATOR } from "./operator";
import type { Tracking } from "./tracking";
import type { Site } from "./types";

/**
 * Polityka prywatności strony klienta, składana z danych firmy i z tego, co klient włączył w panelu
 * (kody statystyk i reklam). Format jak artykuły: "## nagłówek", listy "- punkt" i akapity (components/site/Prose).
 * To wzór do sprawdzenia przez klienta, nie porada prawna: nie dopisujemy faktów, których nie znamy
 * (np. dokładnych okresów przechowywania ani miejsca serwerów).
 */
export function privacyPolicy(site: Site, tracking: Tracking | null | undefined, opts: { aiChat: boolean; updatedAt: number }): string {
  const c = site.company;
  const contact = [c.email && `e-mail ${c.email}`, c.phone && `telefon ${c.phone}`].filter(Boolean).join(", ");
  const t = tracking ?? {};
  const stats = [t.ga4 && "Google Analytics (Google Ireland Limited)", t.gtm && "Google Tag Manager (Google Ireland Limited)"].filter(Boolean) as string[];
  const ads = [t.gads && "Google Ads (Google Ireland Limited)", t.meta && "Piksel Meta (Meta Platforms Ireland Limited)", t.tiktok && "Piksel TikTok (TikTok Technology Limited)"].filter(
    Boolean,
  ) as string[];
  const date = new Date(opts.updatedAt).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Warsaw" });

  const out: string[] = [];
  out.push(
    `## Kto jest administratorem danych\n\nAdministratorem danych osobowych zbieranych przez tę stronę jest ${c.name}${c.address ? `, ${c.address}` : c.city ? `, ${c.city}` : ""}.${
      contact ? ` W sprawach danych osobowych napisz albo zadzwoń: ${contact}.` : ""
    }`,
  );

  const what = [
    "- Formularze kontaktowe: imię, numer telefonu, adres e-mail i treść wiadomości. Używamy ich, żeby odpowiedzieć na zapytanie i przygotować ofertę (art. 6 ust. 1 lit. b RODO) oraz żeby prowadzić dalszy kontakt w tej sprawie (art. 6 ust. 1 lit. f RODO, czyli nasz prawnie uzasadniony interes).",
    opts.aiChat
      ? "- Czat na stronie: treść rozmowy. Odpowiedzi przygotowuje asystent AI, a rozmowę zapisujemy, żeby móc do niej wrócić i odpowiedzieć na pytania, na które asystent nie zna odpowiedzi (art. 6 ust. 1 lit. f RODO). Nie wpisuj w czacie danych wrażliwych, np. o zdrowiu."
      : "- Czat na stronie: treść rozmowy, którą zapisujemy, żeby odpowiedzieć na pytanie (art. 6 ust. 1 lit. f RODO).",
    stats.length || ads.length ? "- Pliki cookie statystyk i reklam: tylko za Twoją zgodą (art. 6 ust. 1 lit. a RODO). Szczegóły niżej." : null,
  ].filter(Boolean);
  out.push(`## Jakie dane zbieramy i po co\n\n${what.join("\n")}`);

  out.push(
    "## Jak długo przechowujemy dane\n\nDane z formularzy i czatu przechowujemy tak długo, jak to potrzebne do obsługi zapytania i ewentualnej współpracy, a potem do czasu przedawnienia możliwych roszczeń. Dane przetwarzane na podstawie zgody przechowujemy do jej cofnięcia. Możesz w każdej chwili poprosić o usunięcie swoich danych.",
  );

  const who = [
    `- dostawca, który utrzymuje tę stronę i panel do obsługi zgłoszeń (${OPERATOR.name}, ${OPERATOR.country}), przetwarzając dane wyłącznie na nasze zlecenie,`,
    "- dostawca poczty e-mail, przez którego przychodzą powiadomienia o nowych zgłoszeniach i nasze odpowiedzi,",
    opts.aiChat ? "- dostawca modelu AI, który przygotowuje odpowiedzi w czacie (Anthropic, USA)," : null,
    ...stats.map((s) => `- ${s}, jeśli zgodzisz się na statystyki,`),
    ...ads.map((s) => `- ${s}, jeśli zgodzisz się na pliki cookie marketingowe,`),
    "- organy publiczne, gdy wymagają tego przepisy.",
  ].filter(Boolean);
  // Dostawca strony ma siedzibę w Tajlandii, więc informacja o przekazaniu poza EOG jest zawsze.
  const usa = opts.aiChat || stats.length > 0 || ads.length > 0;
  out.push(
    `## Komu przekazujemy dane\n\n${who.join("\n")}\n\nCzęść tych dostawców ma siedzibę poza Europejskim Obszarem Gospodarczym (w Tajlandii${usa ? " i w USA" : ""}). Dane trafiają tam na podstawie standardowych klauzul umownych zatwierdzonych przez Komisję Europejską${
      usa ? ", a do firm z USA także na podstawie decyzji Komisji o odpowiednim stopniu ochrony (EU-US Data Privacy Framework)" : ""
    }.`,
  );

  const cookies: string[] = [
    "- Niezbędne: zapamiętanie Twojej decyzji w sprawie plików cookie oraz działanie formularzy i czatu. Nie wymagają zgody.",
  ];
  if (stats.length) cookies.push(`- Statystyki (tylko za zgodą): ${stats.join(", ")}. Pokazują, ile osób odwiedza stronę i skąd przychodzą.`);
  if (ads.length) cookies.push(`- Marketing (tylko za zgodą): ${ads.join(", ")}. Mierzą skuteczność reklam i pomagają je dopasować.`);
  out.push(
    `## Pliki cookie\n\n${cookies.join("\n")}\n\n${
      stats.length || ads.length
        ? "Do czasu Twojej zgody kody statystyk i reklam się nie ładują. Decyzję możesz zmienić w każdej chwili przez link „Ustawienia cookies” w stopce strony. Pliki cookie możesz też usunąć w ustawieniach przeglądarki."
        : "Strona nie używa plików cookie do statystyk ani reklam."
    }`,
  );

  out.push(
    "## Twoje prawa\n\nMasz prawo dostępu do swoich danych, ich sprostowania, usunięcia, ograniczenia przetwarzania i przeniesienia, a także prawo sprzeciwu wobec przetwarzania opartego na naszym prawnie uzasadnionym interesie. Zgodę możesz cofnąć w każdej chwili, co nie wpływa na zgodność z prawem przetwarzania przed jej cofnięciem. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa).",
  );
  out.push(
    "## Czy musisz podać dane\n\nNie, podanie danych jest dobrowolne. Bez numeru telefonu albo adresu e-mail nie będziemy jednak mogli odpowiedzieć na zapytanie. Nie podejmujemy wobec Ciebie decyzji opartych wyłącznie na zautomatyzowanym przetwarzaniu, które wywoływałyby skutki prawne.",
  );
  out.push(`## Zmiany\n\nTę politykę aktualizujemy, gdy zmienia się sposób przetwarzania danych na stronie. Ostatnia zmiana: ${date}.`);
  return out.join("\n\n");
}

/**
 * Polityka prywatności samego serwisu (landing, analiza, panel klienta, płatności). Ten sam format co polityka stron klientów.
 * Wzór do sprawdzenia przez prawnika; opisuje tylko to, co serwis naprawdę robi (bez plików cookie statystyk i reklam).
 */
export function servicePolicy(updated: string): string {
  const o = OPERATOR;
  return [
    `## Kto jest administratorem danych\n\nAdministratorem danych osobowych w serwisie ${BRAND.name} jest ${o.name}, nr rej. ${o.regNo}, ${o.address}. W sprawach danych osobowych napisz na ${o.email}. Przepisy RODO stosujemy w pełni, bo oferujemy usługi firmom i osobom w Polsce.`,
    `## Jakie dane zbieramy i po co\n\n- Darmowa analiza strony: adres Twojej strony i wynik analizy. Do analizy pobieramy publiczne informacje z Twojej strony oraz z wizytówki firmy w Mapach Google (ocena i liczba opinii). Cel: przygotowanie raportu i propozycji nowej strony (art. 6 ust. 1 lit. f RODO, nasz prawnie uzasadniony interes).
- Zamówienie darmowej strony: imię, telefon, adres e-mail i Twoje uwagi. Na e-mail wysyłamy kod, link do podglądu i informacje o zamówieniu (art. 6 ust. 1 lit. b RODO, działania przed zawarciem umowy na Twoje żądanie).
- Nowa strona: dane firmy z obecnej strony (nazwa, adres, telefon, e-mail, opisy, logo i zdjęcia), z których budujemy podgląd nowej strony (art. 6 ust. 1 lit. b RODO).
- Zapytanie o aplikację na zamówienie: imię, firma, e-mail, telefon i opis potrzeb. Kontaktujemy się w sprawie zapytania i przygotowujemy wycenę (art. 6 ust. 1 lit. b RODO, działania przed zawarciem umowy na Twoje żądanie).
- Kontakt telefoniczny, przez WhatsApp i pokazanie strony w naszych realizacjach: tylko gdy zaznaczysz zgodę (art. 6 ust. 1 lit. a RODO). Każdą zgodę możesz wycofać w dowolnej chwili.
- Logowanie do panelu: adres e-mail i jednorazowy kod. Panel służy do obsługi zgłoszeń z Twojej strony, zmian treści i zamówienia (art. 6 ust. 1 lit. b RODO).
- Płatności: kwota, pakiet, status płatności i e-mail. Danych karty nie widzimy, obsługuje je Stripe (art. 6 ust. 1 lit. b i c RODO).
- Wiadomości do nas z panelu: treść i adres do odpowiedzi (art. 6 ust. 1 lit. b i f RODO).
- Adres IP: tylko w pamięci serwera przez kilka minut, żeby ograniczyć liczbę zapytań i chronić serwis przed nadużyciami. Nie zapisujemy go w bazie (art. 6 ust. 1 lit. f RODO).`,
    `## Dane z formularzy na stronach naszych klientów\n\nGdy ktoś wypełni formularz albo napisze na czacie na stronie zrobionej przez ${BRAND.name}, administratorem tych danych jest właściciel tej strony. My przetwarzamy je wyłącznie na jego zlecenie, żeby dostarczyć zgłoszenie do jego panelu. Zasady opisuje polityka prywatności na danej stronie.`,
    `## Jak długo przechowujemy dane\n\nDane przechowujemy tak długo, jak to potrzebne do celu, w którym je zebraliśmy: przez czas podglądu i współpracy, a potem do przedawnienia możliwych roszczeń. Dokumenty płatności trzymamy tak długo, jak wymagają tego przepisy o rachunkowości. Dane przetwarzane na podstawie zgody przechowujemy do jej wycofania. Możesz w każdej chwili poprosić o usunięcie konta, strony w podglądzie i swoich danych.`,
    `## Komu przekazujemy dane\n\n- dostawca serwera, na którym działa serwis i baza danych,
- dostawca poczty e-mail, przez którego wysyłamy kody i powiadomienia,
- Stripe (Stripe Payments Europe Ltd., Irlandia), który obsługuje płatności kartą,
- Anthropic (USA), którego model AI pomaga napisać treści nowej strony i odpowiada w czacie,
- Google (PageSpeed Insights), któremu wysyłamy sam adres strony do pomiaru szybkości,
- dostawcy wyszukiwania (LiteScrape, Serper), którym wysyłamy domenę, nazwę albo telefon firmy, żeby sprawdzić stronę w Google i wizytówkę w Mapach,
- organy publiczne, gdy wymagają tego przepisy.

Część tych dostawców ma siedzibę poza Europejskim Obszarem Gospodarczym (np. w USA). Dane trafiają tam na podstawie decyzji Komisji Europejskiej o odpowiednim stopniu ochrony (EU-US Data Privacy Framework) albo standardowych klauzul umownych zatwierdzonych przez Komisję.`,
    `## Pliki cookie\n\nSerwis używa tylko plików niezbędnych do działania: pliku sesji po zalogowaniu do panelu (ważnego do 30 dni albo do wylogowania). Nie używamy plików cookie do statystyk ani reklam, więc nie pytamy o zgodę. Pliki cookie możesz usunąć w ustawieniach przeglądarki, wtedy trzeba będzie zalogować się ponownie.`,
    `## Twoje prawa\n\nMasz prawo dostępu do swoich danych, ich sprostowania, usunięcia, ograniczenia przetwarzania i przeniesienia, a także prawo sprzeciwu wobec przetwarzania opartego na naszym prawnie uzasadnionym interesie. Zgodę możesz wycofać w każdej chwili, co nie wpływa na zgodność z prawem przetwarzania przed jej wycofaniem. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa). Wystarczy napisać na ${o.email}.`,
    `## Czy musisz podać dane\n\nNie, podanie danych jest dobrowolne. Bez adresu e-mail nie wyślemy jednak kodu ani linku do nowej strony, a bez danych do płatności nie da się kupić strony. Analiza strony działa automatycznie, ale nie podejmujemy wobec Ciebie decyzji opartych wyłącznie na zautomatyzowanym przetwarzaniu, które wywoływałyby skutki prawne.`,
    `## Zmiany\n\nTę politykę aktualizujemy, gdy zmienia się sposób przetwarzania danych w serwisie. Ostatnia zmiana: ${updated}.`,
  ].join("\n\n");
}
