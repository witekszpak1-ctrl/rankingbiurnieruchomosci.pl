import { BRAND, HOSTING_MONTHS, MIN_MONTHS, PLANS, planAmount, PREVIEW_DAYS, READY_IN } from "./landing";
import { OPERATOR } from "./operator";

/**
 * Regulamin serwisu (markdown dla Prose). Fakty bierzemy z oferty i kodu: cennik i abonament z lib/landing.ts,
 * firma z lib/operator.ts, metody płatności jak w lib/stripe.ts. Zmieniasz tekst: zmień też datę na stronie /regulamin.
 */
export function serviceTerms(updated: string): string {
  const o = OPERATOR;
  const b = BRAND.name;
  const prices = PLANS.map((p) => `- ${p.name}: ${planAmount(p, "jednorazowo")} (z utrzymaniem przez ${HOSTING_MONTHS} miesięcy) albo ${planAmount(p, "abonament")} w abonamencie.`).join("\n");
  return [
    `## 1. Kto prowadzi serwis\n\nSerwis ${b} prowadzi ${o.name}, nr rej. ${o.regNo}, ${o.address} (dalej: "my"). Kontakt we wszystkich sprawach: ${o.email}.`,
    `Ten regulamin opisuje zasady korzystania z serwisu, w tym usług świadczonych drogą elektroniczną, zamawiania i kupowania stron. Jest dostępny bezpłatnie pod adresem /regulamin, możesz go zapisać albo wydrukować.`,

    `## 2. Pojęcia\n\n- Klient - firma (osoba prowadząca działalność gospodarczą, spółka albo inna organizacja), która korzysta z serwisu w związku ze swoją działalnością.
- Strona - nowa strona internetowa firmy Klienta przygotowana w serwisie, razem z Panelem.
- Podgląd - bezpłatna wersja Strony, dostępna pod adresem w domenie serwisu, zanim Klient ją kupi.
- Panel - część Strony dostępna po zalogowaniu: zgłoszenia od klientów, poprawki, zamówienie i rozmowa z nami.
- Pakiet - zakres usług wybrany przy zakupie.`,

    `## 3. Dla kogo jest serwis\n\nSerwis jest przeznaczony dla firm. Nie zawieramy umów z osobami, które nie prowadzą działalności gospodarczej.`,
    `Osoba prowadząca jednoosobową działalność gospodarczą, dla której umowa z nami nie ma charakteru zawodowego, ma prawa opisane w punkcie 16.`,
    `Podając adres strony i zamawiając Podgląd, potwierdzasz, że działasz w imieniu tej firmy albo za jej zgodą. Jeśli Podgląd przygotowano bez wiedzy właściciela firmy, na jego prośbę usuniemy go bez zbędnej zwłoki.`,

    `## 4. Bezpłatna analiza i Podgląd\n\n- Analiza strony: po wpisaniu adresu sprawdzamy stronę i przygotowujemy raport (m.in. szybkość według Google PageSpeed Insights i widoczność firmy). Raport ma charakter informacyjny.
- Podgląd: po potwierdzeniu adresu e-mail kodem przygotowujemy nową Stronę ${READY_IN} i wysyłamy link e-mailem. Termin może się wydłużyć, gdy obecna strona firmy nie działa albo blokuje pobieranie treści.
- Podgląd jest bezpłatny przez ${PREVIEW_DAYS} dni i jest ukryty przed wyszukiwarkami. Jeśli w tym czasie nie kupisz Strony, możemy go wyłączyć i usunąć.
- Analiza i Podgląd nic nie kosztują i do niczego nie zobowiązują. Umowę o te usługi zawieramy w chwili potwierdzenia adresu e-mail. Możesz z nich zrezygnować w każdej chwili, pisząc do nas.`,

    `## 5. Panel i wymagania techniczne\n\nDo Panelu logujesz się jednorazowym kodem wysłanym na Twój adres e-mail. Nie przekazuj kodu innym osobom, bo działania w Panelu traktujemy jako działania Klienta.`,
    `Do korzystania z serwisu wystarczy urządzenie z dostępem do internetu, aktualna przeglądarka (np. Chrome, Safari, Firefox, Edge) z włączonym JavaScript i plikami cookie oraz działający adres e-mail. Szczególne zagrożenia korzystania z internetu to m.in. złośliwe oprogramowanie i podszywanie się pod nadawców wiadomości: kod logowania wysyłamy wyłącznie e-mailem i nigdy nie prosimy o niego telefonicznie.`,

    `## 6. Zamówienie i płatność\n\nStronę kupujesz w Panelu, w zakładce "Zamów tę stronę": wybierasz Pakiet i sposób płatności. Aktualny cennik:`,
    prices,
    `- Ceny podajemy w złotych. Kwotę do zapłaty widzisz na stronie płatności przed jej potwierdzeniem.
- Płatności obsługuje Stripe. Płatność jednorazową opłacisz kartą, BLIK-iem albo przez Przelewy24, abonament kartą.
- Umowę sprzedaży Strony zawieramy w chwili potwierdzenia płatności. Potwierdzenie i fakturę wysyłamy na adres e-mail Klienta.
- W Pakiecie "${PLANS[1].name}" zakres automatyzacji i wdrożeń ustalamy razem po zamówieniu, w Panelu albo e-mailem. Ustalony zakres jest częścią umowy.`,

    `## 7. Abonament\n\n- Abonament zawierasz na co najmniej ${MIN_MONTHS} miesięcy. Opłatę pobieramy z karty co miesiąc, z góry.
- Po ${MIN_MONTHS} miesiącach abonament trwa dalej z miesiąca na miesiąc. Możesz go wtedy wypowiedzieć w każdej chwili e-mailem, ze skutkiem na koniec opłaconego miesiąca.
- Przed upływem ${MIN_MONTHS} miesięcy możesz zakończyć abonament, jeśli poważnie naruszymy umowę i nie naprawimy tego w ciągu 14 dni od Twojego zgłoszenia.
- Gdy płatność się nie uda, poprosimy o jej uzupełnienie. Jeśli zaległość trwa dłużej niż 14 dni, możemy wstrzymać działanie Strony, uprzedzając Cię e-mailem.
- Po zakończeniu abonamentu wyłączamy Stronę. Przez 30 dni na Twoją prośbę przekażemy treści Strony i zgłoszenia z Panelu, potem je usuwamy, poza danymi, które musimy przechowywać z mocy prawa.`,

    `## 8. Co robimy po zakupie\n\n- W ciągu jednego dnia roboczego od płatności odzywamy się w sprawie podłączenia Twojej domeny i ostatnich poprawek.
- Domena pozostaje Twoja: rejestrujesz ją i opłacasz u swojego rejestratora, a my podajemy ustawienia, które trzeba w niej wpisać.
- Strona i Panel działają na naszym serwerze. Zakres Pakietu to funkcje opisane w ofercie w chwili zamówienia.
- Płatność jednorazowa obejmuje przygotowanie Strony i jej utrzymanie razem z Panelem przez ${HOSTING_MONTHS} miesięcy od płatności. Przed końcem tego okresu napiszemy e-mailem, na jakich warunkach można przedłużyć utrzymanie. Jeśli go nie przedłużysz, wyłączamy Stronę, a przez 30 dni na Twoją prośbę przekażemy jej treści i zgłoszenia z Panelu, potem je usuwamy.
- Poprawki zgłaszasz w Panelu. Przed publikacją Strony wprowadzamy poprawki według Twoich uwag.`,

    `## 9. Treści na Stronie\n\nTreści Strony przygotowujemy automatycznie, z pomocą sztucznej inteligencji, na podstawie publicznych informacji z obecnej strony firmy i jej wizytówki oraz Twoich uwag. Mogą zawierać błędy, dlatego przed publikacją sprawdź je, zwłaszcza dane firmy, ceny, oferty i obietnice. Za treści opublikowane na Stronie odpowiada Klient.`,
    `Przykładowe artykuły na blogu są ukryte przed wyszukiwarkami, dopóki ich nie zatwierdzisz albo nie zastąpisz własnymi.`,
    `Przekazując nam materiały (teksty, logo, zdjęcia) albo wskazując stronę, z której je pobieramy, potwierdzasz, że masz do nich prawa i że możemy ich użyć na Stronie.`,
    `Na Stronie nie wolno publikować treści niezgodnych z prawem, naruszających prawa innych osób, wprowadzających w błąd ani rozsyłać przez nią spamu i złośliwego oprogramowania. Taką treść możemy zablokować, a o powodach poinformujemy Klienta. Każdy może zgłosić nielegalną treść na Stronie, pisząc na ${o.email}. Zgłoszenia rozpatrujemy bez zbędnej zwłoki.`,

    `## 10. Czat AI na Stronie\n\nCzat na Stronie to asystent AI, który odpowiada odwiedzającym na podstawie treści Strony i bazy wiedzy z Panelu. Informuje rozmówców, że jest asystentem AI. Może się pomylić i nie zastępuje porady specjalisty. Klient dba o to, żeby treści Strony i baza wiedzy były aktualne.`,

    `## 11. Wyniki w Google i chatach AI\n\nProjektujemy Stronę pod wyszukiwarki, chaty AI i jak najwyższy wynik w Google PageSpeed Insights. Nie gwarantujemy jednak pozycji w wynikach wyszukiwania, poleceń w chatach AI, liczby odwiedzin ani zgłoszeń, bo zależą od czynników, na które nie mamy wpływu.`,

    `## 12. Prawa do Strony\n\n- Treści, logo i zdjęcia Klienta oraz zgłoszenia z formularzy należą do Klienta.
- Teksty i grafiki, które przygotowaliśmy dla Strony, po opłaceniu Strony Klient może wykorzystywać w swojej firmie bez ograniczeń czasowych i terytorialnych.
- Oprogramowanie serwisu, Panel, szablony i układ bloków należą do nas. Klient korzysta z nich w ramach Strony przez czas trwania umowy i nie może ich kopiować ani udostępniać innym.
- Do czasu zapłaty Podgląd służy wyłącznie do obejrzenia i oceny Strony.
- Stronę pokazujemy wśród naszych realizacji tylko za zgodą Klienta, którą można wycofać w każdej chwili.`,

    `## 13. Dane osobowe\n\nZasady przetwarzania danych Klienta opisuje polityka prywatności serwisu (link w stopce strony głównej).`,
    `Dane osób, które piszą przez formularze i czat na Stronie, przetwarzamy w imieniu Klienta, który jest ich administratorem. Ten punkt jest umową powierzenia przetwarzania danych (art. 28 RODO):`,
    `- przedmiot i cel: utrzymanie Strony, dostarczanie zgłoszeń do Panelu i powiadomień e-mail oraz odpowiedzi czatu,
- czas: do końca umowy i usunięcia danych, nie dłużej niż 30 dni po jej zakończeniu,
- rodzaj danych: dane kontaktowe (imię, telefon, e-mail), treść wiadomości i rozmów z czatem,
- kategorie osób: klienci i osoby zainteresowane ofertą Klienta,
- przetwarzamy dane wyłącznie na udokumentowane polecenie Klienta, którym jest korzystanie ze Strony i Panelu,
- dostęp mają tylko osoby zobowiązane do zachowania poufności,
- stosujemy środki bezpieczeństwa wymagane przez art. 32 RODO, m.in. szyfrowane połączenia i dostęp do Panelu tylko po zalogowaniu,
- Klient zgadza się na korzystanie z dalszych podmiotów przetwarzających wymienionych w polityce prywatności serwisu (serwer, poczta e-mail, model AI czatu). O planowanej zmianie informujemy e-mailem z wyprzedzeniem, a Klient może się jej sprzeciwić,
- pomagamy Klientowi w obsłudze żądań osób, których dane dotyczą, i w wywiązywaniu się z obowiązków z art. 32-36 RODO,
- o naruszeniu ochrony danych informujemy Klienta bez zbędnej zwłoki,
- po zakończeniu umowy usuwamy dane albo zwracamy je Klientowi, według jego wyboru,
- udostępniamy informacje potrzebne do wykazania przestrzegania tych obowiązków i umożliwiamy audyt po wcześniejszym uzgodnieniu terminu.`,

    `## 14. Dostępność serwisu\n\nDbamy o to, żeby serwis i Strony działały bez przerw. Mogą się zdarzyć krótkie przerwy techniczne i awarie dostawców, z których korzystamy. Prace planowane staramy się przeprowadzać w godzinach małego ruchu.`,

    `## 15. Reklamacje i odpowiedzialność\n\nReklamację wyślij na ${o.email}. Opisz problem i podaj adres Strony albo e-mail, na który założono Podgląd. Odpowiadamy w ciągu 14 dni.`,
    `W umowach z firmami odpowiadamy tylko za szkody wyrządzone z naszej winy, do wysokości kwot zapłaconych przez Klienta w ostatnich 12 miesiącach, i nie odpowiadamy za utracone korzyści. To ograniczenie nie dotyczy szkód wyrządzonych umyślnie ani osób, o których mowa w punkcie 16.`,

    `## 16. Jednoosobowa działalność z prawami konsumenta\n\nJeśli prowadzisz jednoosobową działalność gospodarczą i umowa z nami nie ma dla Ciebie charakteru zawodowego (co wynika zwłaszcza z rodzaju działalności wpisanego w CEIDG), korzystasz z części przepisów chroniących konsumentów:`,
    `- możesz odstąpić od umowy w ciągu 14 dni od jej zawarcia bez podania przyczyny. Wystarczy wiadomość na ${o.email}, np.: "Odstępuję od umowy zakupu Strony [adres] zawartej dnia [data]. Imię i nazwisko, adres firmy, data",
- zwrot płatności wysyłamy w ciągu 14 dni od otrzymania wiadomości, tą samą metodą, którą zapłacono,
- jeśli wyraźnie poprosisz o rozpoczęcie usługi (np. podłączenie domeny i publikację) przed upływem 14 dni, przy odstąpieniu zapłacisz za część wykonaną do tej chwili,
- nie obowiązują Cię postanowienia regulaminu sprzeczne z przepisami chroniącymi konsumentów, w tym ograniczenie odpowiedzialności z punktu 15,
- przysługują Ci uprawnienia z przepisów o zgodności treści i usług cyfrowych z umową.`,

    `## 17. Zmiany regulaminu\n\nRegulamin możemy zmienić z ważnych powodów, takich jak zmiana przepisów, oferty albo funkcji serwisu. O zmianie informujemy Klientów e-mailem co najmniej 14 dni przed jej wejściem w życie. Jeśli nie akceptujesz zmiany, możesz przed tym dniem wypowiedzieć umowę. Zakupy opłacone przed zmianą rozliczamy według wersji regulaminu z dnia zamówienia.`,

    `## 18. Postanowienia końcowe\n\nDo umów zawieranych w serwisie stosujemy prawo polskie. Spory rozstrzyga sąd właściwy według przepisów ogólnych. Wobec osób, o których mowa w punkcie 16, wybór prawa nie odbiera ochrony, którą dają im bezwzględnie obowiązujące przepisy. Umowy zawieramy w języku polskim. Regulamin obowiązuje od ${updated}.`,
  ].join("\n\n");
}
