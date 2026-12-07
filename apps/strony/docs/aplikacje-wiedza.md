# Baza wiedzy flyilo.com: problemy firm, rozwiązania, liczby, pytania

Stan na: 7 grudnia 2026. Przygotowane jako baza wiedzy dla czatu AI na flyilo.com i dla formularza kwalifikacyjnego.

## 0. Jak korzystać z tego pliku (instrukcja dla czatu i zespołu)

- flyilo robi na zamówienie aplikacje AI, automatyzacje, CRM-y, generatory ofert, portale klienta, systemy rezerwacji, raporty, kalkulatory, odczyt dokumentów przez AI i obsługę zapytań dla małych i średnich firm w Polsce. Typowa cena: 10-30 tys. zł. Płatność, gdy aplikacja pasuje.
- Główna myśl: nie sprzedajemy "aplikacji", tylko rozwiązanie konkretnego problemu (gubione zapytania, godziny nad ofertami, telefony o status, przepisywanie danych). Czat zawsze zaczyna od problemu klienta, a dopiero potem mówi o narzędziu.
- Zasada liczb: liczby z sekcji 3 mają źródło i rok. Wszystko, co dotyczy efektów naszych wdrożeń, jest oznaczone jako **szacunek** i nie wolno tego podawać jako faktu ani gwarancji. Przy szacunkach czat mówi "zwykle", "w podobnych firmach", "do sprawdzenia na Twoich danych".
- Zasada uczciwości: czat nie obiecuje konkretnych oszczędności, nie mówi, że AI się nie myli, nie twierdzi, że integracja z każdym programem jest możliwa bez sprawdzenia. Jeśli coś zależy od szczegółów, mówi to wprost i proponuje krótką rozmowę.
- Miejsca oznaczone **[DO UZUPEŁNIENIA PRZEZ FLYILO]** to fakty o naszej ofercie, których research nie mógł ustalić (np. warunki utrzymania, gdzie stoją serwery). Przed publikacją trzeba je wpisać albo usunąć.

---

## 1. Najczęstsze problemy operacyjne małych i średnich firm

Kontekst polski w liczbach (szczegóły i linki w sekcji 3):
- Z AI korzystało w 2024 r. ok. 5,9% polskich firm (dane GUS/Eurostat, firmy od 10 osób), przy średniej UE 13,5%. Polska jest w ogonie UE.
- 77% firm, które nie używają AI, nie planuje jej wdrażać, "dopóki nie będzie to konieczne" (PIE, 2025).
- 61% firm deklaruje brak wystarczających kompetencji cyfrowych w zespole (cytowane przez Symfonię).
- Od 1 lutego 2026 r. wszystkie firmy muszą odbierać faktury zakupowe w KSeF, od 1 kwietnia 2026 r. większość musi w nim wystawiać faktury, a najmniejsi od 1 stycznia 2027 r. To wymusza porządkowanie obiegu dokumentów w prawie każdej firmie.

Wniosek dla flyilo: większość polskich MŚP nie ma "problemu z AI". Ma problem z czasem, chaosem w danych i wolną obsługą klienta. AI i automatyzacja to tylko sposób, żeby to naprawić.

### 1.1. Ręczne przepisywanie danych między programami
- Objaw: te same dane klienta wpisywane 2-4 razy (mail, Excel, program do faktur, magazyn). Kopiuj-wklej z PDF do systemu.
- Dane: wprowadzanie danych to najczęściej wskazywane czasochłonne zadanie pracowników małych firm (38%), dalej tworzenie dokumentów (34%), faktury (33%) i kopiowanie danych między źródłami (31%) (Zapier, 2021). 94% pracowników MŚP deklaruje, że wykonuje powtarzalne, czasochłonne zadania.
- Koszt: czas plus błędy. Badania arkuszy kalkulacyjnych pokazują, że błąd w pojedynczych komórkach zdarza się w ok. 1-5% przypadków, a w dużych arkuszach prawie zawsze jest co najmniej jeden błąd (Panko).
- Rozwiązanie flyilo: jedno miejsce na dane i automatyczne przekazywanie dalej (formularz, CRM, faktura przez API, raport). Odczyt danych z PDF/zdjęć przez AI z weryfikacją człowieka.

### 1.2. Excel zamiast systemu
- Objaw: "nasz system to plik na dysku". Kilka wersji pliku, nadpisywanie, brak historii zmian, jeden człowiek rozumie formuły.
- Dane: w badaniach Panko odsetek arkuszy z co najmniej jednym błędem wynosił 80-90% i więcej. W polskim badaniu Polcom (cytowanym w artykule sponsorowanym Spider's Web, 2026) 52% firm deklaruje strategię "gaszenia pożarów" w IT, a tylko 23% faktycznie coś wdraża.
- Rozwiązanie flyilo: prosta aplikacja webowa "na wzór Excela", ale z kontami użytkowników, uprawnieniami, historią zmian, przypomnieniami i raportami. Import obecnego arkusza na start.

### 1.3. Gubione leady i brak follow-upu
- Objaw: zapytania przychodzą mailem, telefonem, z Facebooka, WhatsAppa, formularza. Nikt nie wie, kto odpisał. Klient, który nie odpowiedział na ofertę, jest zapominany.
- Dane: w badaniu Sellizer polskich firm fotowoltaicznych (2021) 42,2% w ogóle nie odpowiedziało na zapytanie, tylko 7% firm, które wysłały ofertę, zrobiło jakikolwiek follow-up, a 80% poddało się po pierwszym kontakcie.
- Rozwiązanie flyilo: prosty CRM ze wspólną skrzynką zapytań ze wszystkich kanałów, statusami, przypomnieniami o kontakcie i automatycznymi wiadomościami po X dniach.

### 1.4. Wolne odpowiadanie na zapytania
- Objaw: odpowiedź następnego dnia albo po weekendzie. Klient w tym czasie dzwoni do konkurencji.
- Dane: firmy, które próbowały skontaktować się z leadem w ciągu godziny, miały prawie 7 razy większą szansę na rozmowę kwalifikującą niż te, które robiły to godzinę później (Harvard Business Review, 2011, 1,25 mln leadów). W polskim badaniu firm PV tylko 20,9% odpowiedziało w ciągu godziny (Sellizer, 2021). 90% klientów uważa natychmiastową odpowiedź na pytanie do obsługi za ważną, a 60% rozumie "natychmiast" jako 10 minut lub mniej (HubSpot, 2018).
- Rozwiązanie flyilo: asystent AI odpowiadający od razu (24/7) na typowe pytania, zbierający dane do wyceny i umawiający rozmowę; powiadomienie handlowca na telefon; automatyczna pierwsza odpowiedź z konkretem, a nie "odezwiemy się".

### 1.5. Oferty i wyceny robione godzinami
- Objaw: każdą ofertę składa się ręcznie w Wordzie, z cennika w Excelu. Właściciel jest wąskim gardłem, bo tylko on umie liczyć.
- Dane: w badaniu Sellizer (PV, 2021) tylko 52,1% ofert dotarło w ciągu 24 godzin, 15,5% po ponad 5 dniach, a dwie po ponad 20 dniach. Handlowcy spędzają tylko ok. 28% tygodnia na samej sprzedaży (Salesforce, 2023).
- Rozwiązanie flyilo: generator ofert (formularz lub kalkulator, który z kilku odpowiedzi tworzy gotowy PDF z cennika firmy), wersje ofert, link do oferty z informacją, czy klient ją otworzył.

### 1.6. Telefony klientów o status ("i co z moim zleceniem?")
- Objaw: klienci dzwonią i piszą, żeby dowiedzieć się, na jakim etapie jest zlecenie, naprawa, przesyłka, wniosek.
- Dane: w e-commerce pytania "gdzie jest moje zamówienie" to w danych cytowanych przez dostawców ok. 18-21% wszystkich zgłoszeń do obsługi (Gorgias, DigitalGenius, dane wtórne; rozrzut 10-35%).
- Rozwiązanie flyilo: portal klienta lub link do statusu, automatyczne SMS/mail/WhatsApp przy zmianie etapu, czat AI, który odpowiada na pytanie o status na podstawie danych z systemu.

### 1.7. Faktury, dokumenty, KSeF
- Objaw: faktury zakupowe w mailach, papierowe dokumenty do przepisania, ręczne parowanie płatności, dokumenty dosyłane do biura rachunkowego na ostatnią chwilę.
- Dane: przetworzenie jednej faktury zakupowej kosztuje średnio 12,88 USD i trwa 17,4 dnia, a w najlepszych (zautomatyzowanych) firmach 2,78 USD i 3,1 dnia (Ardent Partners, 2024, dane USA). KSeF obowiązuje przy odbiorze faktur od 1 lutego 2026 r.
- Rozwiązanie flyilo: odczyt dokumentów przez AI (faktury, umowy, protokoły, zamówienia), automatyczne przypisanie do kontrahenta i projektu, przypomnienia o płatnościach, eksport do programu księgowego.

### 1.8. Grafik, rezerwacje i nieobecności
- Objaw: rezerwacje przez telefon w godzinach pracy, kalendarz na kartce lub w kilku miejscach, klienci, którzy nie przychodzą.
- Dane: wg Booksy aż 60% rezerwacji online dokonuje się poza godzinami otwarcia salonu (Booksy, 2017). Przypomnienia SMS zmniejszają liczbę nieobecności średnio o ok. 25% (z ok. 21% do 15% wizyt) wg metaanalizy w BMJ Open (2016). W Polsce w 2023 r. przepadło blisko 1,3 mln wizyt na NFZ (mp.pl).
- Rozwiązanie flyilo: rezerwacje online 24/7 dopasowane do zasad firmy (np. różne czasy usług, kilka stanowisk, zadatki), przypomnienia, lista rezerwowa, grafik pracowników.

### 1.9. Raportowanie ręcznie
- Objaw: co miesiąc ktoś spędza dzień lub dwa na zbieraniu danych z kilku miejsc do raportu dla właściciela. Decyzje "na czuja".
- Rozwiązanie flyilo: pulpit (dashboard) z najważniejszymi liczbami aktualizowany automatycznie, raport tygodniowy na maila, alerty (np. spadek zapytań, zaległe płatności).

### 1.10. Wiedza rozproszona, brak jednego miejsca
- Objaw: "zapytaj Kasię, ona wie". Procedury w głowach, w mailach, w WhatsAppie.
- Dane: pracownicy wiedzy spędzają ok. 1,8 godziny dziennie na szukaniu i zbieraniu informacji (McKinsey, 2012). Asana podaje, że ok. 58-60% czasu pracy umysłowej to "praca o pracy": szukanie informacji, przełączanie się między aplikacjami, dopytywanie o status (Asana, 2021 i 2023).
- Rozwiązanie flyilo: firmowa baza wiedzy z asystentem AI, który odpowiada na pytania pracowników na podstawie dokumentów firmy i podaje źródło.

### 1.11. Onboarding nowych pracowników
- Objaw: nowa osoba przez tygodnie dopytuje o wszystko, odciąga doświadczonych.
- Dane: w badaniu obsługi klienta asystent AI zwiększył produktywność średnio o 14%, a u najmniej doświadczonych pracowników o 34% (Brynjolfsson, Li, Raymond, NBER 2023, opublikowane w QJE 2025).
- Rozwiązanie flyilo: asystent AI z wiedzą firmy, checklisty wdrożeniowe, szablony odpowiedzi.

### 1.12. Za dużo narzędzi, które się nie łączą
- Objaw: osobny program do faktur, osobny do maili, osobny kalendarz, CRM, którego nikt nie używa.
- Dane: pracownicy tracą blisko 7 godzin tygodniowo na obsługę niespójnych narzędzi (Freshworks, cytowane przez Spider's Web, 2026). 53% firm nie osiągnęło planowanego zwrotu z inwestycji w oprogramowanie (tamże).
- Rozwiązanie flyilo: zamiast kolejnego programu łączymy istniejące (API, automatyzacje) albo robimy jedną aplikację dopasowaną do sposobu pracy firmy.

### 1.13. Właściciel jako wąskie gardło
- Objaw: wszystkie wyceny, decyzje i odpowiedzi idą przez właściciela. Firma nie może rosnąć bez niego.
- Dane: w raporcie EFL (2023) jednoosobowe zarządzanie powodowało problemy w 71% MŚP.
- Rozwiązanie flyilo: spisanie reguł właściciela w kalkulatorze, generatorze ofert lub asystencie AI, tak żeby pracownik mógł przygotować 80% pracy, a właściciel tylko zatwierdzał.

### 1.14. Obsługa powtarzalnych pytań klientów
- Objaw: te same 20 pytań codziennie (ceny, terminy, dojazd, dokumenty, "czy robicie X").
- Rozwiązanie flyilo: czat AI na stronie, w Messengerze lub WhatsAppie, oparty na wiedzy firmy, z przekazaniem do człowieka w trudnych sprawach. Od 2 sierpnia 2026 r. trzeba informować klienta, że rozmawia z AI (art. 50 AI Act).

---

## 2. Branże: problemy, rozwiązania, efekt

Uwaga: kolumna "efekt" to **szacunek** na podstawie typowych procesów w takich firmach, a nie zmierzone dane. Czat powinien mówić "w podobnych firmach zwykle", a nie "oszczędzisz".

### 2.1. Biura nieruchomości
Problemy:
1. Zapytania z portali (Otodom, OLX, Facebook) w kilku miejscach, wolna odpowiedź, gubione leady.
2. Ręczne dopasowywanie ofert do klientów ("mam coś dla pana" pamiętane w głowie).
3. Przepisywanie ofert na kilka portali i do PDF dla klienta.
4. Umawianie prezentacji, telefony "czy to mieszkanie jest aktualne".
5. Brak wiedzy, który agent co obiecał klientowi.
Rozwiązania:
- CRM nieruchomości: wspólna skrzynka leadów z portali, statusy, przypomnienia.
- Automatyczne dopasowanie: nowa oferta trafia do klientów, których kryteria pasują (mail/WhatsApp).
- Generator PDF oferty z danych nieruchomości, w stylu biura.
- Asystent AI na stronie odpowiadający na pytania o oferty i umawiający prezentacje.
Efekt (szacunek): odpowiedź na lead w minutach zamiast godzin, kilka godzin tygodniowo mniej na przepisywanie ofert na agenta.

### 2.2. Budowlanka i remonty
Problemy:
1. Wyceny robione wieczorami przez właściciela, często po kilka dni.
2. Brak kontroli kosztów na budowie (materiały, roboczogodziny), wychodzi dopiero na końcu.
3. Telefony klientów "kiedy wejdziecie", "na jakim etapie".
4. Protokoły, zdjęcia, zmiany zakresu w SMS-ach i na WhatsAppie.
5. Grafik ekip na kilka budów.
Rozwiązania:
- Kalkulator wycen (m2, standard, materiały) generujący ofertę PDF.
- Aplikacja budowy: zdjęcia, protokoły, zmiany zakresu z akceptacją klienta.
- Portal klienta ze statusem prac i harmonogramem.
- Ewidencja czasu i materiałów z telefonu, raport rentowności zlecenia.
Efekt (szacunek): wstępna wycena w kilkanaście minut zamiast kilku godzin; mniej sporów o zakres dzięki zapisanym zmianom.

### 2.3. OZE: fotowoltaika, pompy ciepła, magazyny energii
Problemy:
1. Duża liczba zapytań z reklam, niska jakość części leadów.
2. Wolne odpowiedzi i brak follow-upu (w badaniu Sellizer 2021: 42,2% firm nie odpowiedziało, 7% robiło follow-up).
3. Dobór instalacji i wycena wymagają danych (zużycie, dach, rachunki).
4. Wnioski o dotacje, dokumenty, zgłoszenia do operatora.
5. Serwis i przeglądy po montażu.
Rozwiązania:
- Formularz kwalifikujący z kalkulatorem wstępnej mocy i ceny.
- Odczyt rachunku za prąd ze zdjęcia przez AI (zużycie, taryfa).
- CRM z automatycznym follow-upem (dzień 2, 5, 10).
- Lista kontrolna dokumentów do dotacji z przypomnieniami.
Efekt (szacunek): handlowiec dzwoni tylko do zakwalifikowanych leadów z gotowymi danymi; follow-up przestaje zależeć od pamięci.

### 2.4. Biura rachunkowe
Problemy:
1. Klienci dosyłają dokumenty późno, w różnych formatach (zdjęcia, PDF, papier).
2. Ręczne przepisywanie i dekretacja dokumentów spoza KSeF.
3. Ciągłe pytania klientów ("ile mam zapłacić VAT", "czy dostaliście").
4. Przypominanie o terminach i brakach.
5. Przejście klientów na KSeF w 2026-2027 r.
Rozwiązania:
- Portal klienta biura: wgrywanie dokumentów, lista braków, terminy, kwoty do zapłaty.
- Odczyt dokumentów przez AI (paragony, umowy, dokumenty zagraniczne) z eksportem do programu księgowego.
- Automatyczne przypomnienia o terminach i brakach.
- Asystent AI odpowiadający klientom na typowe pytania na podstawie danych biura.
Efekt (szacunek): mniej maili i telefonów "czy dostaliście"; dokumenty spływają wcześniej dzięki przypomnieniom.

### 2.5. Gabinety: medyczne, fizjoterapia, beauty, weterynarze
Problemy:
1. Rezerwacje tylko przez telefon, recepcja przeciążona.
2. Nieobecności (no-show). ZnanyLekarz podawał ok. 30% nieodbytych wizyt u pediatrów i dermatologów i 40% w poradniach snu.
3. Przypomnienia o kontrolach, szczepieniach, kolejnych zabiegach.
4. Ankiety i zgody przed wizytą na papierze.
5. Te same pytania o ceny i przygotowanie do zabiegu.
Rozwiązania:
- Rezerwacje online 24/7 dopasowane do usług i specjalistów, przypomnienia SMS z potwierdzeniem lub odwołaniem.
- Zadatki lub przedpłaty przy usługach z wysokim ryzykiem nieobecności.
- Formularze i zgody online przed wizytą.
- Automatyczne zaproszenia na kolejną wizytę (np. szczepienie psa, kontrola za 6 miesięcy).
Efekt: przypomnienia SMS zmniejszają nieobecności średnio o ok. 25% (BMJ Open, 2016, dane medyczne). Reszta: szacunek.
Uwaga: dane medyczne to dane szczególnej kategorii (RODO, art. 9). Taki projekt wymaga dodatkowej staranności i umowy powierzenia.

### 2.6. Warsztaty samochodowe
Problemy:
1. Telefony "czy auto gotowe".
2. Wycena naprawy i akceptacja dodatkowych prac przez telefon, bez śladu.
3. Historia napraw klienta w zeszycie.
4. Przypomnienia o przeglądach, wymianie opon, oleju.
5. Zamawianie części i kontrola, co przyszło.
Rozwiązania:
- Status naprawy SMS/WhatsApp z linkiem, akceptacja dodatkowych prac jednym kliknięciem (ze zdjęciem usterki).
- Karta pojazdu z historią napraw.
- Automatyczne przypomnienia sezonowe (opony) i przeglądowe.
- Rezerwacja terminów online.
Efekt (szacunek): wyraźnie mniej telefonów o status; sezonowe przypomnienia zapełniają grafik w okresach wymiany opon.

### 2.7. Przeprowadzki, transport, logistyka
Problemy:
1. Wycena wymaga wiedzy o ilości rzeczy, piętrach, dostępie; klienci opisują to chaotycznie.
2. Planowanie ekip i aut na kilka zleceń dziennie.
3. Klienci pytają o godzinę przyjazdu.
4. Dokumenty przewozowe, protokoły szkód, zdjęcia.
5. Rozliczenia kierowców i kosztów paliwa.
Rozwiązania:
- Kalkulator przeprowadzki (lista mebli, piętro, winda, odległość) z wyceną od ręki; AI szacujące objętość ze zdjęć jako wsparcie, nie wyrocznia.
- Planer zleceń z kalendarzem ekip i aut.
- Automatyczne powiadomienia o przyjeździe.
- Aplikacja kierowcy: protokoły, zdjęcia, podpis klienta.
Efekt (szacunek): wstępna wycena bez wizji lokalnej dla prostych zleceń; mniej telefonów "o której będziecie".

### 2.8. Catering i gastronomia
Problemy:
1. Zamówienia cateringowe (eventy, firmy) przez maila i telefon, ręczne wyceny menu.
2. Zmiany liczby osób i diet w ostatniej chwili.
3. Planowanie zakupów i produkcji pod zamówienia.
4. Alergeny i etykiety.
5. Rozliczenia z firmami (abonamenty, zestawienia miesięczne).
Rozwiązania:
- Konfigurator zamówienia cateringowego z wyceną i ofertą PDF.
- Panel zmian dla klienta z terminem granicznym (np. do 12:00 dzień wcześniej).
- Automatyczne listy zakupów i produkcji z zamówień.
- Zestawienia miesięczne dla klientów firmowych.
Efekt (szacunek): mniej pomyłek przy zmianach; kuchnia rano dostaje gotową listę.

### 2.9. E-commerce
Problemy:
1. Pytania "gdzie jest moje zamówienie" (ok. 18-21% zgłoszeń wg danych dostawców).
2. Zwroty i reklamacje mailem, bez statusu.
3. Opisy produktów i tłumaczenia robione ręcznie.
4. Stany magazynowe rozjechane między sklepem, marketplace'ami i programem magazynowym.
5. Brak raportu marży na produkcie i kanale.
Rozwiązania:
- Czat AI odpowiadający o status zamówienia na podstawie danych ze sklepu i przewoźnika.
- Formularz zwrotów i reklamacji ze statusem i automatycznymi etykietami.
- Generator opisów produktów przez AI z kontrolą człowieka.
- Raport marży łączący sklep, reklamy i koszty.
Efekt (szacunek): część pytań o status obsługiwana bez człowieka; opisy produktów w minutach zamiast godzin.

### 2.10. Szkoły, kursy, korepetycje, szkolenia
Problemy:
1. Zapisy, listy oczekujących i płatności ręcznie.
2. Przypominanie o ratach i zaległościach.
3. Obecności i komunikacja z rodzicami lub kursantami.
4. Dobór grupy lub poziomu (test poziomujący).
5. Certyfikaty i zaświadczenia.
Rozwiązania:
- System zapisów z płatnościami online i listą rezerwową.
- Automatyczne przypomnienia o płatnościach.
- Test poziomujący online z automatycznym przydziałem do grupy.
- Generator certyfikatów.
Efekt (szacunek): sekretariat przestaje ręcznie gonić płatności; mniej pustych miejsc dzięki liście rezerwowej.

### 2.11. Agencje marketingowe i kreatywne
Problemy:
1. Raporty dla klientów co miesiąc składane ręcznie z kilku paneli.
2. Akceptacje materiałów w mailach, wersje się mieszają.
3. Brief zbierany chaotycznie.
4. Kontrola godzin i rentowności klienta.
5. Wyceny projektów.
Rozwiązania:
- Automatyczne raporty z Meta, Google, GA4 w jednym widoku dla klienta.
- Portal akceptacji materiałów z historią wersji.
- Formularz briefu z AI, które dopytuje o braki.
- Ewidencja czasu i raport rentowności klienta.
Efekt (szacunek): raport miesięczny z dni do godzin; mniej rund poprawek przez lepszy brief.

### 2.12. Produkcja (małe i średnie zakłady)
Problemy:
1. Zamówienia i specyfikacje od klientów w różnych formatach (mail, rysunek, PDF).
2. Wyceny jednostkowe zależne od materiału, czasu maszyn, ilości.
3. Brak wiedzy, na jakim etapie jest zlecenie na hali.
4. Kontrola jakości na papierze.
5. Planowanie produkcji w Excelu.
Rozwiązania:
- Odczyt zamówień i specyfikacji przez AI do ustrukturyzowanej karty zlecenia.
- Kalkulator kosztu i ceny z parametrów.
- Prosta aplikacja hali: tablet lub telefon na stanowisku, statusy zleceń, zdjęcia QC.
- Portal klienta ze statusem zamówienia.
Efekt (szacunek): szybsze wyceny zapytań ofertowych; handlowiec widzi status bez chodzenia na halę.

### 2.13. Kancelarie prawne i doradcze
Problemy:
1. Terminy procesowe i umowne w kalendarzach prywatnych.
2. Przygotowanie powtarzalnych pism i umów.
3. Przegląd długich dokumentów.
4. Pytania klientów o stan sprawy.
5. Rozliczanie godzin.
Rozwiązania:
- Rejestr spraw z terminami i przypomnieniami.
- Generator pism i umów z szablonów kancelarii.
- AI do streszczania i wyszukiwania w dokumentach, z odnośnikiem do konkretnego fragmentu (zawsze do weryfikacji prawnika).
- Portal klienta ze statusem sprawy.
- Ewidencja czasu i rozliczenia.
Efekt (szacunek): krótszy pierwszy szkic powtarzalnych pism; mniej telefonów o status.
Uwaga: tajemnica zawodowa. Dane klientów nie mogą trafiać do narzędzi, które uczą się na danych. Wymaga ustalenia, gdzie są przetwarzane.

### 2.14. Hurtownie i dystrybucja
Problemy:
1. Zamówienia od stałych klientów mailem, telefonem, SMS-em, ręcznie wpisywane do systemu (np. Subiekt, Optima).
2. Pytania o dostępność i ceny indywidualne.
3. Przypominanie o płatnościach i limitach kupieckich.
4. Handlowcy w terenie bez aktualnych danych.
Rozwiązania:
- Panel B2B dla klientów: składanie zamówień, ceny indywidualne, dostępność, historia, faktury.
- Odczyt zamówień z maili i PDF przez AI do systemu sprzedaży.
- Aplikacja handlowca z danymi klienta i stanami.
- Automatyczne przypomnienia o płatnościach.
Efekt (szacunek): mniej przepisywania zamówień; klienci zamawiają sami poza godzinami pracy.

### 2.15. Usługi B2B (IT, sprzątanie, ochrona, serwis techniczny, HR)
Problemy:
1. Zgłoszenia serwisowe w mailach i na telefon, bez numeru i statusu.
2. Umowy, SLA, terminy przeglądów.
3. Protokoły z wykonanych prac.
4. Ofertowanie powtarzalnych usług.
5. Rozliczanie ekip i podwykonawców.
Rozwiązania:
- System zgłoszeń z portalem klienta, numerem, statusem i SLA.
- Harmonogram przeglądów z automatycznymi zleceniami.
- Aplikacja mobilna dla technika: protokół, zdjęcia, podpis.
- Generator ofert z cennika usług.
Efekt (szacunek): klient widzi status bez dzwonienia; protokoły gotowe od razu po wizycie.

---

## 3. Liczby o czasie, automatyzacji i AI (ze źródłami)

Zasada: każda liczba ma źródło i rok. Część danych pochodzi od dostawców oprogramowania (Zapier, Asana, HubSpot, Salesforce, Booksy), którzy mają interes w pokazywaniu problemu; należy to mówić uczciwie.

### 3.1. Polska: cyfryzacja i AI w firmach
- Ok. 5,9% polskich firm (od 10 pracowników) korzystało z AI w 2024 r.; średnia UE 13,5%. Źródło: Eurostat/GUS 2024, omówienie: [ANSA, 2025](https://ansa.it/amp/english/news/science_tecnology/2025/01/23/13.5-of-eu-companies-use-ai-up-5.5_ce69ca57-f969-4ab9-9a3e-6bf89f894fb6.html), [Eurostat, 2025](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20250123-3).
- W UE w 2024 r. AI używało 11,2% małych, 20,9% średnich i 41,1% dużych firm; w Polsce wzrost 2023-2024 tylko o 2,2 p.p. Źródło: [trade.gov.pl, 2025](https://trade.gov.pl/en/news/artificial-intelligence-in-the-european-union-leaders-and-outsiders).
- W 2025 r. AI używało już ok. 20% firm w UE. Źródło: [Eurostat, 2025](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20251211-2).
- 77% firm, które nie korzystają z AI, nie planuje wdrożenia, dopóki nie będzie konieczne; szacunki użycia AI w Polsce wahają się od ok. 6% do 16% w zależności od metody (mikrofirmy 16%, małe 15% wg PIE/MRiT). Źródło: PIE, raport "AI w polskich przedsiębiorstwach", 2025, omówienie: [podatki.biz, 2025](https://www.podatki.biz/artykuly/z-ai-korzysta-mniej-niz-co-szosta-firma-w-polsce-a-pozostale-nie-planuja-jej-wdrazac_16_60083.htm).
- Udział dużych firm używających AI w Polsce wzrósł z 17,46% (2021) do 32,96% (2024). Źródło: [PARP, Monitoring cyfryzacji, 2026](https://www.parp.gov.pl/component/content/article/90199:cyfryzacja-polskich-firm-widoczny-postep-ale-wiele-obszarow-wciaz-wymaga-poprawy).
- 61% firm deklaruje brak wystarczających kompetencji cyfrowych w zespole. Źródło: [Symfonia, blog](https://symfonia.pl/blog/aktualnosci-symfonii/cyfryzacja-msp-raport-z-badan/) (rok badania do sprawdzenia w oryginale).
- MŚP to 99,8% firm w Polsce. Źródło: [PARP, Raport o stanie sektora MŚP 2026](https://en.parp.gov.pl/storage/publications/pdf/ROSS_2026___29-04-2026.pdf).
- Badanie Polcom "Transformacja cyfrowa sektora MŚP": 52% firm "gasi pożary" w IT, 67% planuje cyfryzację, 23% faktycznie coś wdraża. Źródło wtórne (artykuł sponsorowany): [Spider's Web, 2026](https://spidersweb.pl/2026/05/ile-systemow-ma-twoja-firma.html).
- W 71% MŚP jednoosobowe zarządzanie powodowało problemy, w 78% kryzysy z powodu działania na zbyt wielu frontach. Źródło: [EFL Raport 2023](https://efl.pl/wp-content/uploads/2023/10/EFL_Raport_2023.pdf).

### 3.2. Szybkość odpowiedzi na zapytania i sprzedaż
- Firmy próbujące skontaktować się z leadem w ciągu godziny miały prawie 7 razy większą szansę na kwalifikację leada niż te, które zrobiły to godzinę później (badanie 1,25 mln leadów, 42 firmy). Źródło: [Harvard Business Review, 2011](https://hbr.org/2011/03/the-short-life-of-online-sales-leads).
- Kontakt w ciągu 5 minut zamiast 30 minut dawał 21 razy większą szansę na kwalifikację leada (Lead Response Management Study, MIT/InsideSales, 2007, ok. 15 tys. leadów). Uwaga: często błędnie przypisywane HBR. Omówienie: [Workato](https://workato.com/the-connector/lead-response-time-study), [Cirrus Insight](https://www.cirrusinsight.com/blog/response-time-statistics).
- Kontakt w pierwszej minucie dawał wg Velocify 391% wyższą konwersję (3,5 mln leadów, 2012). Metodologia niejasna, cytować ostrożnie. Źródło: [Velocify, slajdy](https://www.slideshare.net/slideshow/velocify-ultimatecontactstrategyinfographic/25970182).
- Polskie firmy fotowoltaiczne (204 firmy, 2021): 42,2% nie odpowiedziało na zapytanie, 20,9% odpowiedziało w ciągu godziny, 67% w ciągu 24 godzin; tylko 52,1% ofert dotarło w ciągu doby, 15,5% po ponad 5 dniach; follow-up zrobiło 7% firm, 80% poddało się po pierwszym kontakcie. Źródło: [Sellizer, 2021](https://www.sellizer.com/blog/how-does-the-photovoltaics-industry-handle-proposals-report).
- Handlowcy spędzają tylko 28% tygodnia na sprzedaży, resztę na administracji i wprowadzaniu danych. Źródło: [Salesforce State of Sales, 2023](https://www.salesforce.com/news/stories/sales-research-2023/).
- 90% klientów uważa natychmiastową odpowiedź na pytanie do obsługi za ważną lub bardzo ważną; 60% rozumie "natychmiast" jako 10 minut lub mniej. Źródło: HubSpot Research 2018, cytowane w [HubSpot State of Service 2022](https://hubspot.com/hubfs/assets/flywheel%20campaigns/HubSpot%20Annual%20State%20of%20Service%20Report%20-%202022.pdf) i [blog HubSpot](https://blog.hubspot.com/service/customer-responsiveness).

### 3.3. Czas tracony na powtarzalną pracę
- 94% pracowników MŚP wykonuje powtarzalne, czasochłonne zadania; najczęściej wprowadzanie danych (38%), tworzenie dokumentów (34%), faktury (33%), kopiowanie danych między źródłami (31%). 88% firm uważa, że automatyzacja pomaga konkurować z większymi; 34% zauważyło mniej błędów, 28% szybszy kontakt z leadami. Źródło: [Zapier, State of Business Automation, 2021](https://zapier.com/blog/state-of-business-automation-2024/).
- Co piąty właściciel małej firmy korzystający z automatyzacji oszczędza dzięki niej 5-10+ godzin tygodniowo. Źródło: Zapier 2020, omówienie: [Zapier, raport dla małych firm](https://zapier.com/pt-br/blog/automation-report-small-business).
- Ok. 60% czasu pracowników wiedzy to "praca o pracy" (szukanie informacji, przełączanie aplikacji, dopytywanie o status). Źródło: [Asana Anatomy of Work Index 2021](https://asana.com/resources/anatomy-of-work-index); w edycji 2023: 58%.
- Pracownicy wiedzy spędzają ok. 1,8 godziny dziennie (9,3 h tygodniowo) na szukaniu i zbieraniu informacji. Źródło: [McKinsey Global Institute, The social economy, 2012](https://www.mckinsey.com/industries/technology-media-and-telecommunications/our-insights/the-social-economy).
- Często cytowana liczba "2,5 godziny dziennie, ok. 30% dnia pracy na szukanie informacji" przypisywana jest IDC, ale oryginał trudno zweryfikować. Lepiej używać danych McKinsey. Omówienie: [Cottrill Research](https://cottrillresearch.com/various-survey-statistics-workers-spend-too-much-time-searching-for-information/).
- Pracownicy tracą blisko 7 godzin tygodniowo na obsługę niespójnych narzędzi; 53% firm nie osiągnęło zakładanego zwrotu z oprogramowania; 43% wdrożeń przekroczyło budżet w pierwszym roku. Źródło: Freshworks "Cost of Complexity", cytowane w [Spider's Web, 2026](https://spidersweb.pl/2026/05/ile-systemow-ma-twoja-firma.html).
- Obecne technologie, w tym generatywna AI, mają teoretyczny potencjał zautomatyzowania czynności zajmujących 60-70% czasu pracowników (potencjał, nie realne wdrożenia). Źródło: [McKinsey, The economic potential of generative AI, 2023](https://www.mckinsey.com/capabilities/mckinsey-digital/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier).

### 3.4. Efekty AI w praktyce
- Asystent AI w obsłudze klienta (5 179 konsultantów): +14% rozwiązanych spraw na godzinę średnio, +34% u nowych i najmniej doświadczonych. Źródło: [Brynjolfsson, Li, Raymond, NBER 2023](https://www.nber.org/papers/w31161), opublikowane w Quarterly Journal of Economics 2025.
- 75% pracowników wiedzy używa AI w pracy; 78% z nich przynosi własne narzędzia (ryzyko dla danych firmy); tylko 39% dostało szkolenie od pracodawcy. Źródło: [Microsoft i LinkedIn, Work Trend Index, 2024](https://news.microsoft.com/source/2024/05/08/microsoft-and-linkedin-release-the-2024-work-trend-index-on-the-state-of-ai-at-work/).
- Tylko ok. 5% firmowych pilotaży generatywnej AI daje mierzalny efekt finansowy; zakupy od zewnętrznych dostawców udają się ok. 2 razy częściej (ok. 67%) niż budowa wewnętrzna (ok. 33%); największy zwrot daje automatyzacja zaplecza (back office), a nie marketing. Źródło: MIT NANDA, "The GenAI Divide", 2025, omówienie: [Fortune, 2025](https://fortune.com/2025/08/18/mit-report-95-percent-generative-ai-pilots-at-companies-failing-cfo/). Uwaga: małe badanie, głównie duże firmy. Wniosek dla flyilo: zaczynać od konkretnego procesu, nie od "wdrożenia AI".

### 3.5. Dokumenty, faktury, błędy
- Koszt przetworzenia jednej faktury zakupowej: 12,88 USD średnio vs 2,78 USD w najlepszych firmach; czas 17,4 dnia vs 3,1 dnia. Źródło: Ardent Partners, State of ePayables 2024, omówienie: [Bottomline](https://www.bottomline.com/resources/blog/hidden-and-not-so-hidden-costs-of-manual-accounts-payable). Dane z USA, w Polsce koszty pracy są inne, ale proporcje są podobne.
- W badaniach arkuszy kalkulacyjnych ok. 80-90% arkuszy zawierało istotne błędy; w metaanalizie 94% z 88 badanych arkuszy miało co najmniej jeden błąd; błędy w pojedynczych komórkach na poziomie ok. 1-5%. Źródło: R. Panko, przegląd badań, [arXiv](https://arxiv.org/pdf/0801.3114).
- KSeF: od 1 lutego 2026 r. obowiązek wystawiania dla firm ze sprzedażą powyżej 200 mln zł i obowiązek odbierania faktur w KSeF dla wszystkich; od 1 kwietnia 2026 r. wystawianie dla pozostałych; od 1 stycznia 2027 r. dla najmniejszych (sprzedaż fakturowa do 10 tys. zł miesięcznie). Źródła: [ksef.podatki.gov.pl](https://ksef.podatki.gov.pl/etapy-wdrozenia-ksef), [podatki.gov.pl](https://www.podatki.gov.pl/aktualnosci/ostatni-etap-wdrozenia-ksef-zmiany-od-1-stycznia-2027-r).

### 3.6. Rezerwacje i nieobecności
- 60% rezerwacji online w salonach powstaje poza godzinami otwarcia. Źródło: [Booksy, 2017](https://biz.booksy.com/pl-pl/blog/umawianie-wizyt-24-7-co-to-znaczy-dla-biznesu) (dane własne platformy).
- Powiadomienia SMS zmniejszają ryzyko nieobecności o ok. 25% (z ok. 21% do 15%), metaanaliza 26 badań. Źródło: [BMJ Open, 2016](https://pubmed.ncbi.nlm.nih.gov/27798006/).
- Przypomnienia telefoniczne i SMS obniżają nieobecności średnio o ok. 34% wartości wyjściowej. Źródło: [przegląd systematyczny, 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3188816/).
- W 2023 r. przepadło blisko 1,3 mln wizyt na NFZ. Źródło: [mp.pl](https://www.mp.pl/pacjent/aktualnosci/341045,w-2023-r-przepadlo-blisko-13-mln-wizyt-na-nfz).
- ZnanyLekarz: pacjenci najczęściej nie przychodzą do poradni snu (40% wizyt), pediatrów i dermatologów (30%); serwis deklarował spadek "zapominalskich" o ponad 65% dzięki przypomnieniom (dane własne, starsze). Źródło: [mp.pl](https://www.mp.pl/pacjent/aktualnosci/141639,nawet-co-trzeci-pacjent-nie-przychodzi-na-umowiona-wizyte).

### 3.7. E-commerce
- Pytania "gdzie jest moje zamówienie" to ok. 18-21% zgłoszeń do obsługi sklepów (dane Gorgias i DigitalGenius, cytowane wtórnie; rozrzut 10-35%). Źródła: [ClickPost](https://www.clickpost.ai/en-us/blog/wismo-statistics), [Ship24 o wiarygodności tych danych](https://www.ship24.com/blog/why-common-wismo-statistics-are-hard-to-verify).
- 78% polskich internautów kupiło coś w sieci przynajmniej raz. Źródło: [Gemius, E-commerce w Polsce 2024](https://gemius.com/blog/foreign-purchases-used-products-and-blik-payments-the-report-ecommerce-in-poland-2024/).

### 3.8. Prawo: AI Act i chatboty
- Od 2 sierpnia 2026 r. obowiązuje art. 50 AI Act: użytkownik musi wiedzieć, że rozmawia z systemem AI, jeśli nie jest to oczywiste. Od 2 lutego 2025 r. obowiązują zakazane praktyki i obowiązek kompetencji w zakresie AI. Źródła: [gov.pl, 2026](https://www.gov.pl/web/cyfryzacja/ai-act--co-sie-zmienilo-2-sierpnia-2026-roku), [Grant Thornton](https://grantthornton.pl/publikacja/ai-act-od-2-sierpnia-2026-r-jak-przygotowac-firme-do-nowych-obowiazkow/).

### 3.9. Szacunki flyilo (NIE są to dane badawcze)
Poniższe liczby to **szacunek** oparty na typowych procesach w małych firmach. Służą do rozmowy, nie do obietnic. Zawsze liczymy na danych konkretnej firmy.
- **Szacunek:** ręczne przygotowanie oferty z cennika w Excelu i Wordzie to zwykle 30-120 minut; generator ofert skraca to do kilku minut plus sprawdzenie.
- **Szacunek:** przepisanie jednego dokumentu (faktura, zamówienie) ręcznie to 2-5 minut; z odczytem AI i weryfikacją człowieka zwykle poniżej minuty na dokument.
- **Szacunek:** firma, która dostaje 20-50 zapytań tygodniowo, traci kilka godzin tygodniowo na pierwsze odpowiedzi i dopytywanie o dane; asystent AI może przejąć zebranie podstawowych informacji.
- **Szacunek:** miesięczny raport składany ręcznie z kilku źródeł to zwykle 4-16 godzin; automatyczny pulpit robi to bez udziału człowieka po wdrożeniu.
- Wzór do rozmowy z klientem (nie szacunek, tylko rachunek): oszczędność miesięczna = godziny tygodniowo × 4,3 × koszt godziny pracy. Przykład: 8 h tygodniowo × 4,3 × 60 zł = ok. 2 064 zł miesięcznie, czyli aplikacja za 20 tys. zł zwraca się po ok. 10 miesiącach. Do tego dochodzą efekty trudniejsze do policzenia: mniej utraconych klientów, mniej błędów.

---

## 4. Pytania właścicieli firm i proponowane odpowiedzi flyilo

Skąd te pytania: lista powstała na podstawie typowych tematów w wątkach przedsiębiorców (grupy na Facebooku, fora, r/smallbusiness, sekcje "Ludzie pytają też" w Google) oraz obiekcji opisanych w źródłach z sekcji 3. Nie są to dosłowne cytaty. Odpowiedzi są propozycjami do wykorzystania przez czat; fragmenty **[DO UZUPEŁNIENIA PRZEZ FLYILO]** trzeba potwierdzić.

### 4.1. Ogólne: czy to dla mnie

1. **Czy moja firma jest za mała na aplikację na zamówienie?**
Niekoniecznie. Wielkość nie jest kryterium, ważne jest, ile czasu lub pieniędzy traci się na problem. Jeśli powtarzalna czynność zabiera komuś kilka godzin tygodniowo albo przez wolne odpowiedzi tracisz klientów, warto policzyć. Jeśli problem zajmuje godzinę w miesiącu, uczciwie powiemy, że nie ma sensu.

2. **Czym to się różni od gotowego programu (CRM, Booksy, Fakturownia)?**
Gotowy program jest świetny, jeśli pasuje do Twojego sposobu pracy, i często to doradzamy. Aplikacja na zamówienie ma sens, gdy płacisz za kilka programów, które się nie łączą, gdy pracownicy obchodzą system Excelem albo gdy proces jest specyficzny (wyceny, kalkulacje, dokumenty). Często łączymy jedno z drugim: zostawiamy Twój program do faktur, a dorabiamy brakujący element.

3. **Nie wiem dokładnie, czego potrzebuję. Czy to problem?**
Nie. Większość klientów przychodzi z problemem ("gubimy zapytania", "oferty robią się za długo"), a nie z gotową specyfikacją. Zaczynamy od rozmowy o tym, jak dziś wygląda praca, i proponujemy rozwiązanie.

4. **Od czego zacząć automatyzację w firmie?**
Od jednego procesu, który najczęściej się powtarza i najbardziej boli: zwykle obsługa zapytań, oferty, przepisywanie dokumentów albo telefony o status. Badania pokazują, że projekty AI udają się częściej, gdy dotyczą konkretnego procesu, a nie ogólnego "wdrożenia AI".

5. **Czy AI zastąpi moich pracowników?**
W małych firmach zwykle nie o to chodzi. Celem jest zdjęcie z ludzi przepisywania, szukania i odpowiadania na te same pytania, żeby mieli czas na klientów i trudniejsze sprawy. W badaniu obsługi klienta AI najbardziej pomagało nowym pracownikom (+34% wydajności).

6. **Czy to w ogóle działa w polskich firmach?**
Tak, ale Polska jest na początku drogi: w 2024 r. AI używało ok. 6% firm przy średniej UE 13,5%. To oznacza, że firmy, które teraz uporządkują procesy, mają przewagę nad konkurencją.

7. **Czym się zajmujecie, w skrócie?**
Rozwiązujemy problemy operacyjne małych i średnich firm, robiąc dopasowane aplikacje i automatyzacje: CRM, generatory ofert, kalkulatory, portale klienta, rezerwacje, raporty, odczyt dokumentów przez AI, asystentów do obsługi zapytań.

8. **Dla jakich branż pracujecie?**
Dla firm usługowych, handlowych i produkcyjnych, m.in. nieruchomości, budowlanka, OZE, biura rachunkowe, gabinety, warsztaty, transport, gastronomia, e-commerce, szkoły, agencje, kancelarie, hurtownie i usługi B2B. Problemy są w nich zaskakująco podobne.

### 4.2. Koszt i zwrot

9. **Ile to kosztuje?**
Typowo 10-30 tys. zł za aplikację, zależnie od zakresu i integracji. Dokładną cenę podajemy po rozmowie i opisaniu zakresu, przed rozpoczęciem pracy.

10. **Dlaczego tak tanio w porównaniu z software house'ami?**
Robimy wąskie, konkretne aplikacje pod jeden problem, a nie wielkie systemy, i korzystamy z nowoczesnych narzędzi, w tym AI, które przyspieszają programowanie. Nie budujemy funkcji "na zapas".

11. **Co znaczy "płacę, gdy aplikacja pasuje"?**
Płacisz, gdy aplikacja działa tak, jak ustaliliśmy, i pasuje do Twojej pracy. **[DO UZUPEŁNIENIA PRZEZ FLYILO: dokładne zasady, np. czy jest zaliczka, ile rund poprawek, kto ocenia "pasuje"]**.

12. **Kiedy mi się to zwróci?**
To zależy od tego, ile czasu dziś tracisz. Prosty rachunek: godziny tygodniowo × 4,3 × koszt godziny pracy. Przy 8 godzinach tygodniowo i 60 zł za godzinę to ok. 2 tys. zł miesięcznie, więc aplikacja za 20 tys. zł zwraca się po ok. 10 miesiącach. Do tego dochodzą klienci, których przestajesz tracić. Policzymy to razem na Twoich liczbach.

13. **Czy są koszty miesięczne?**
Mogą być: serwer, ewentualnie opłaty za AI (zależnie od liczby użyć), SMS-y, utrzymanie. **[DO UZUPEŁNIENIA PRZEZ FLYILO: model opłat za hosting i utrzymanie]**. Zawsze podajemy je przed startem, żeby nie było niespodzianek.

14. **Czy da się dostać dofinansowanie?**
Bywają programy wsparcia cyfryzacji (np. PARP, fundusze regionalne), ale zmieniają się i mają swoje warunki. Nie obiecujemy dotacji; możemy przygotować opis projektu, który przyda się do wniosku.

15. **Czy nie taniej kupić abonament na gotowy CRM?**
Często tak, i jeśli gotowe narzędzie rozwiązuje Twój problem, powiemy to. Własna aplikacja wygrywa, gdy gotowe programy wymagają obchodzenia ich Excelem, gdy płacisz za wiele licencji albo gdy kluczowy jest Twój własny sposób wyceny lub obsługi.

16. **Co jeśli zapłacę, a pracownicy nie będą tego używać?**
To najczęstszy powód porażek wdrożeń. Dlatego projektujemy aplikację wokół tego, jak ludzie już pracują, robimy ją możliwie prostą i angażujemy osoby, które będą jej używać, już przy testach.

### 4.3. Czas i proces

17. **Ile trwa zrobienie aplikacji?**
Zależy od zakresu. **[DO UZUPEŁNIENIA PRZEZ FLYILO: typowy czas, np. 2-6 tygodni]**. Termin podajemy przy wycenie.

18. **Ile mojego czasu to zajmie?**
Najwięcej na początku: rozmowa o procesie i przykłady dokumentów (oferty, cenniki, arkusze). Potem krótkie testy i uwagi. Nie musisz pisać specyfikacji.

19. **Jak wygląda współpraca krok po kroku?**
Rozmowa o problemie, propozycja rozwiązania i ceny, budowa, testy na Twoich danych, poprawki, uruchomienie i wdrożenie zespołu. **[DO UZUPEŁNIENIA PRZEZ FLYILO: dopasować do realnego procesu]**.

20. **Czy mogę zobaczyć, jak to będzie wyglądać, przed zamówieniem?**
**[DO UZUPEŁNIENIA PRZEZ FLYILO: czy robicie makietę/demo przed decyzją]**. Możemy pokazać przykłady podobnych rozwiązań.

21. **Co, jeśli w trakcie zmienię zdanie?**
To normalne, bo dopiero widząc aplikację, widać, czego brakuje. Drobne zmiany robimy w ramach projektu, większe wyceniamy osobno i zawsze przed zrobieniem.

### 4.4. AI: czy działa, czy się myli

22. **Czy AI się myli?**
Tak, może się mylić, i uczciwie to mówimy. Dlatego projektujemy rozwiązania tak, żeby w ważnych miejscach decydował człowiek: AI przygotowuje, człowiek zatwierdza. Asystenci odpowiadają na podstawie wiedzy Twojej firmy, a gdy nie znają odpowiedzi, przekazują sprawę pracownikowi zamiast zgadywać.

23. **Czy chatbot nie zrazi klientów?**
Zły chatbot tak. Dobry odpowiada od razu na proste pytania (ceny, terminy, status), a w trudnych sprawach przekazuje rozmowę człowiekowi. Klienci oczekują szybkiej odpowiedzi: 60% uważa za "natychmiastową" odpowiedź do 10 minut.

24. **Czy klient musi wiedzieć, że rozmawia z AI?**
Tak. Od 2 sierpnia 2026 r. AI Act wymaga informowania o rozmowie z AI, jeśli nie jest to oczywiste. Nasze asystenty to uwzględniają.

25. **Jak dokładny jest odczyt faktur i dokumentów przez AI?**
Przy czytelnych dokumentach zwykle bardzo dobry, przy słabych zdjęciach i nietypowych wzorach gorszy. Dlatego zawsze jest etap sprawdzenia przez człowieka, a system zaznacza pola, co do których nie ma pewności. Dokładność sprawdzamy na Twoich prawdziwych dokumentach przed wdrożeniem.

26. **Na jakiej AI to działa? ChatGPT?**
Korzystamy ze sprawdzonych modeli dużych dostawców, dobranych do zadania. **[DO UZUPEŁNIENIA PRZEZ FLYILO: jakich dostawców używacie]**. Ważne: korzystamy z nich przez wersje firmowe (API), a nie przez darmowe czaty.

27. **Czy AI uczy się na moich danych i czy trafią do konkurencji?**
Przez firmowe API główni dostawcy deklarują, że domyślnie nie trenują modeli na danych klientów. Szczegóły zależą od dostawcy i umowy; pokażemy je przed startem. Twoje dane nie są udostępniane innym klientom flyilo.

28. **Moi pracownicy już używają ChatGPT. Po co mi coś więcej?**
Badanie Microsoft (2024) pokazało, że 78% osób korzystających z AI w pracy używa własnych narzędzi, często prywatnych kont. To ryzyko dla danych firmy, a efekt zależy od tego, kto umie pisać polecenia. Aplikacja na zamówienie zamyka to w jednym, bezpiecznym procesie, połączonym z Twoimi danymi.

### 4.5. Bezpieczeństwo i RODO

29. **Czy to jest zgodne z RODO?**
Projektujemy rozwiązania z myślą o RODO: zbieramy tylko potrzebne dane, ustalamy uprawnienia, podpisujemy umowę powierzenia przetwarzania danych. **[DO UZUPEŁNIENIA PRZEZ FLYILO: czy podpisujecie DPA standardowo]**.

30. **Gdzie będą przechowywane dane?**
**[DO UZUPEŁNIENIA PRZEZ FLYILO: lokalizacja serwerów, np. UE]**. Powiemy to przed startem i zapiszemy w umowie.

31. **Mam dane medyczne lub objęte tajemnicą (gabinet, kancelaria). Czy to możliwe?**
Tak, ale wymaga więcej staranności: to dane szczególnej kategorii. Ustalamy, które dane w ogóle mogą trafić do modelu AI, gdzie są przetwarzane i kto ma do nich dostęp. Czasem lepiej, żeby AI w ogóle nie widziało danych osobowych.

32. **Co z kopiami zapasowymi i awariami?**
**[DO UZUPEŁNIENIA PRZEZ FLYILO: kopie zapasowe, częstotliwość, czas przywrócenia]**.

33. **Kto ma dostęp do aplikacji?**
Tylko osoby, którym nadasz konta, z uprawnieniami dopasowanymi do roli (np. handlowiec widzi swoich klientów, właściciel wszystko).

### 4.6. Integracje z obecnymi programami

34. **Czy to połączy się z moim programem do faktur (Fakturownia, inFakt, wFirma)?**
Programy online do faktur zwykle mają API. Na przykład Fakturownia ma publiczne API, przez które można automatycznie wystawiać faktury i pobierać ich status. Konkretną integrację zawsze sprawdzamy przed wyceną.

35. **A z Subiektem (GT, nexo)?**
Często tak, ale zależy od wersji i licencji. Integracje z Subiektem nexo zwykle wymagają wersji PRO albo dodatkowej licencji Sfera. Sprawdzimy, co masz, i powiemy, czy i jak to połączyć.

36. **A z Comarch Optima?**
Optima ma mechanizmy wymiany i importu dokumentów, ale możliwości zależą od wersji i modułów. Czasem najprostszą drogą jest eksport pliku do importu. Sprawdzamy to indywidualnie, przed wyceną.

37. **Czy mogę dalej używać Excela?**
Tak. Możemy zaimportować Twoje arkusze, a aplikacja może eksportować dane do Excela. Wiele firm zostawia Excel do analiz, a codzienną pracę przenosi do aplikacji, gdzie nikt nie nadpisze cudzych danych.

38. **A Google (Gmail, Kalendarz, Arkusze), Outlook?**
To zwykle najprostsze integracje: zapytania z maila do CRM, wizyty w kalendarzu, dane do arkusza.

39. **Czy to połączy się z Facebookiem, Instagramem, WhatsAppem, Otodomem, Allegro?**
W wielu przypadkach tak, przez oficjalne interfejsy tych serwisów, ale każdy ma swoje zasady i ograniczenia. Sprawdzamy przed wyceną i mówimy, co da się zrobić automatycznie, a co nie.

40. **Czy to będzie działać z KSeF?**
Jeśli aplikacja wystawia lub pobiera faktury, robimy to przez Twój program księgowy lub fakturowy, który obsługuje KSeF, albo przez integrację z KSeF. Od 1 lutego 2026 r. wszystkie firmy odbierają faktury przez KSeF, co ułatwia automatyczne pobieranie dokumentów kosztowych.

41. **Mamy stary program, którego nikt nie chce ruszać. Co wtedy?**
Często da się go zostawić i dorobić aplikację obok, wymieniającą dane przez plik lub bazę. Ocenimy to po zobaczeniu programu.

### 4.7. Utrzymanie, rozwój, własność

42. **Kto utrzymuje aplikację po wdrożeniu?**
**[DO UZUPEŁNIENIA PRZEZ FLYILO: model opieki, abonament, czas reakcji]**.

43. **Co, jeśli firma się rozwinie i będę potrzebować więcej?**
Aplikację można rozbudowywać: nowe moduły, użytkownicy, integracje. Robimy ją tak, żeby dało się dodawać funkcje bez budowania od nowa. Każdą rozbudowę wyceniamy osobno.

44. **Do kogo należy aplikacja i kod?**
**[DO UZUPEŁNIENIA PRZEZ FLYILO: prawa do kodu, dostęp do repozytorium, eksport danych]**. Dane zawsze należą do Ciebie i możesz je wyeksportować.

45. **Co, jeśli flyilo przestanie istnieć?**
Uczciwe pytanie. **[DO UZUPEŁNIENIA PRZEZ FLYILO: przekazanie kodu, dokumentacja, możliwość przejęcia przez innego programistę]**.

46. **Czy aplikacja działa na telefonie?**
Tak, nasze aplikacje działają w przeglądarce na komputerze i telefonie. **[DO UZUPEŁNIENIA PRZEZ FLYILO: czy robicie aplikacje natywne iOS/Android]**.

47. **Czy potrzebuję własnego informatyka?**
Nie. Aplikacja jest przygotowana tak, żeby korzystali z niej zwykli pracownicy, a sprawy techniczne bierze na siebie flyilo. **[potwierdzić w ramach modelu utrzymania]**

### 4.8. Ludzie i wdrożenie

48. **Czy moi pracownicy to ogarną? Mamy osoby, które nie lubią komputerów.**
Projektujemy aplikacje tak prosto, jak się da: tylko te przyciski, których ktoś potrzebuje. Zwykle wystarczy krótkie szkolenie. W polskich firmach 61% deklaruje braki kompetencji cyfrowych, więc to częsta sytuacja, a nie wyjątek.

49. **Jak przekonać zespół, który boi się, że AI zabierze im pracę?**
Pokazać, że zabiera najnudniejsze zadania (przepisywanie, odpowiadanie na te same pytania), a nie stanowisko. Dobrze działa zaangażowanie pracowników w testy i wybór, co automatyzować najpierw.

50. **Czy będzie szkolenie?**
**[DO UZUPEŁNIENIA PRZEZ FLYILO: forma szkolenia, nagrania, instrukcja]**.

51. **Ile osób może korzystać z aplikacji?**
To zależy od projektu, ale zwykle nie ma opłat za każdego użytkownika jak w gotowych programach. **[potwierdzić]**

### 4.9. Konkretne zastosowania

52. **Czy zrobicie mi kalkulator wyceny na stronę?**
Tak, to jedno z najczęstszych zastosowań. Klient wpisuje kilka parametrów i dostaje widełki ceny albo gotową ofertę, a Ty dostajesz zakwalifikowany kontakt.

53. **Czy AI może odpowiadać na maile klientów?**
Może przygotowywać propozycje odpowiedzi na podstawie wiedzy firmy, które pracownik zatwierdza jednym kliknięciem, a na proste pytania odpowiadać samodzielnie. Zaczynamy zwykle od trybu "AI proponuje, człowiek wysyła".

54. **Czy da się automatycznie przypominać klientom o płatnościach?**
Tak, na podstawie terminów z programu do faktur albo z aplikacji: przypomnienie przed terminem i po nim, z linkiem do płatności.

55. **Czy możecie zrobić portal, w którym klient sam sprawdzi status?**
Tak. Klient dostaje link lub login i widzi etap zlecenia, dokumenty i terminy. To zwykle wyraźnie zmniejsza liczbę telefonów.

56. **Czy AI może przygotowywać raporty?**
Tak: zbiera dane z kilku źródeł, układa w pulpit i może dopisać krótkie podsumowanie, co się zmieniło. Liczby pochodzą z systemu, a nie są "wymyślane" przez AI.

57. **Mam dużo dokumentów i procedur. Czy pracownicy mogą pytać AI zamiast mnie?**
Tak, to firmowa baza wiedzy z asystentem. Odpowiada na podstawie Twoich dokumentów i pokazuje, skąd wziął odpowiedź. Jeśli czegoś nie ma w dokumentach, mówi, że nie wie.

---

## 5. Pytania kwalifikacyjne do formularza

Cel: w 1-2 minuty zrozumieć problem, skalę i gotowość do zakupu, bez zniechęcania. Kolejność od najłatwiejszych pytań. Pytania 1-6 wymagane, 7-12 opcjonalne lub pokazywane warunkowo.

### P1. Jaka to branża?
- Nieruchomości
- Budowlanka, remonty, wykończenia
- OZE (fotowoltaika, pompy ciepła)
- Biuro rachunkowe
- Gabinet (medyczny, fizjoterapia, beauty, weterynarz)
- Warsztat samochodowy, serwis
- Transport, przeprowadzki, logistyka
- Gastronomia, catering
- Sklep internetowy
- Szkoła, kursy, szkolenia
- Agencja marketingowa lub kreatywna
- Produkcja
- Kancelaria, doradztwo
- Hurtownia, dystrybucja
- Inne usługi dla firm
- Inna (pole tekstowe)

### P2. Ile osób pracuje w firmie?
- Tylko ja
- 2-5
- 6-20
- 21-50
- 51-250
- Powyżej 250

### P3. Co najbardziej Ci przeszkadza? (wielokrotny wybór, max 3)
- Gubimy zapytania albo odpowiadamy za wolno
- Przygotowanie ofert i wycen trwa za długo
- Przepisujemy dane ręcznie między programami
- Pracujemy w Excelu, robi się chaos
- Klienci ciągle dzwonią o status zlecenia
- Faktury i dokumenty zabierają za dużo czasu
- Rezerwacje, grafik albo nieobecności klientów
- Raporty robimy ręcznie, brakuje mi liczb
- Wiedza jest w głowach ludzi, wdrażanie nowych osób trwa
- Odpowiadamy w kółko na te same pytania klientów
- Inne (pole tekstowe)

### P4. Ile czasu tygodniowo zespół traci na ten problem?
- Mniej niż 2 godziny
- 2-5 godzin
- 5-10 godzin
- 10-20 godzin
- Ponad 20 godzin
- Nie wiem, ale czuję, że dużo

### P5. Z czego teraz korzystacie? (wielokrotny wybór)
- Excel lub Arkusze Google
- Program do faktur online (Fakturownia, inFakt, wFirma, inny)
- Subiekt (GT, nexo)
- Comarch Optima lub inny program Comarch
- Inny program księgowy lub ERP
- CRM (Pipedrive, Livespace, HubSpot, inny)
- System rezerwacji (Booksy, ZnanyLekarz, inny)
- Sklep internetowy (Shoper, WooCommerce, Shopify, inny) lub Allegro
- Poczta i kalendarz Google lub Microsoft
- Głównie mail, telefon, WhatsApp, kartki
- Inne (pole tekstowe)

### P6. Jaki budżet bierzesz pod uwagę na rozwiązanie tego problemu?
- Do 10 tys. zł
- 10-20 tys. zł
- 20-30 tys. zł
- Powyżej 30 tys. zł
- Nie wiem, najpierw chcę wiedzieć, ile to może dać

### P7. Kiedy chcesz to mieć?
- Jak najszybciej, problem jest pilny
- W ciągu 1-3 miesięcy
- W ciągu pół roku
- Na razie się rozglądam

### P8. Kto podejmuje decyzję o takim zakupie?
- Ja sam/sama
- Ja razem ze wspólnikiem lub zarządem
- Ktoś inny, ja zbieram informacje

### P9. Ile zapytań od klientów lub zleceń macie mniej więcej w tygodniu? (pokazywać, gdy w P3 zaznaczono zapytania, oferty, status lub te same pytania)
- Do 10
- 10-30
- 30-100
- Ponad 100

### P10. Czy próbowaliście już to rozwiązać?
- Nie, to pierwsze podejście
- Tak, gotowym programem, ale nie pasował
- Tak, ktoś zrobił coś na zamówienie, ale nie działa dobrze
- Tak, sami w Excelu lub narzędziach typu Zapier/Make
- Tak, próbowaliśmy ChatGPT

### P11. Opisz jednym-dwoma zdaniami, jak dziś wygląda ten proces (pole tekstowe, opcjonalne)
Podpowiedź w polu: "Np. zapytania przychodzą mailem i z Facebooka, szef odpisuje wieczorem, ofertę robimy w Wordzie z cennika w Excelu."

### P12. Jak wolisz porozmawiać?
- Telefon
- Wideorozmowa
- Mail
- WhatsApp

Pola kontaktowe na końcu: imię, firma, e-mail lub telefon, zgoda na kontakt w sprawie zapytania (wymagana) i link do polityki prywatności. Nie zbierać więcej danych osobowych niż potrzeba.

### Prosta punktacja (do wewnętrznego użytku, szacunkowa)
- Gorący lead: P4 co najmniej 5-10 h, P6 co najmniej 10-20 tys. zł albo "nie wiem", P7 do 3 miesięcy, P8 "ja" lub "ja ze wspólnikiem". Kontakt tego samego dnia.
- Ciepły: spełnia 2-3 z powyższych. Kontakt w ciągu 1-2 dni z propozycją rozmowy.
- Wczesny etap: P4 poniżej 2 h albo P7 "rozglądam się". Wysłać materiały (przykłady, kalkulator oszczędności), kontakt za kilka tygodni.
- Firma jednoosobowa z budżetem do 10 tys. zł: uczciwie zaproponować gotowe narzędzia lub mniejszą automatyzację, jeśli flyilo taką robi.

Wskazówka dla czatu: po wypełnieniu formularza czat może od razu policzyć orientacyjną stratę: środek przedziału z P4 × 4,3 × przyjęty koszt godziny (np. 50-80 zł) i pokazać to jako szacunek, z zaznaczeniem, że to rachunek przybliżony.

---

## 6. Źródła (zbiorczo)

Polska:
- [PARP, Cyfryzacja polskich firm, monitoring 2019-2025 (2026)](https://www.parp.gov.pl/component/content/article/90199:cyfryzacja-polskich-firm-widoczny-postep-ale-wiele-obszarow-wciaz-wymaga-poprawy)
- [PARP, Raport o stanie sektora MŚP 2026](https://en.parp.gov.pl/storage/publications/pdf/ROSS_2026___29-04-2026.pdf)
- [PARP, Raport końcowy z pilotażu AI w MŚP (2025)](https://redakcja.parp.gov.pl/storage/publications/pdf/Raport-koncowy-z-procesu-AI-w-MSP.DAS-27_02_2025.pdf)
- [PIE, AI w polskich przedsiębiorstwach (2025), omówienie podatki.biz](https://www.podatki.biz/artykuly/z-ai-korzysta-mniej-niz-co-szosta-firma-w-polsce-a-pozostale-nie-planuja-jej-wdrazac_16_60083.htm)
- [PIE, PointP 5/2025 AI w firmach](https://pie.net.pl/wp-content/uploads/2025/09/PointP-5-2025_AI-w-Firmach.pdf)
- [Mastercard, Stan cyfryzacji w Polsce MŚP i konsumenci (2025)](https://www.mastercard.com/content/dam/mccom/eu/poland/uslugi-doradcze/raport/stan-cyfryzacji-w-polsce-MsP-i%20konsumenci-Raport-Mastercard-Listopad-2025.pdf)
- [Symfonia, Cyfryzacja MŚP](https://symfonia.pl/blog/aktualnosci-symfonii/cyfryzacja-msp-raport-z-badan/)
- [Sellizer, oferty w branży PV (2021)](https://www.sellizer.com/blog/how-does-the-photovoltaics-industry-handle-proposals-report)
- [Booksy, rezerwacje 24/7](https://biz.booksy.com/pl-pl/blog/umawianie-wizyt-24-7-co-to-znaczy-dla-biznesu)
- [mp.pl, 1,3 mln przepadłych wizyt NFZ w 2023](https://www.mp.pl/pacjent/aktualnosci/341045,w-2023-r-przepadlo-blisko-13-mln-wizyt-na-nfz)
- [mp.pl, co trzeci pacjent nie przychodzi (ZnanyLekarz)](https://www.mp.pl/pacjent/aktualnosci/141639,nawet-co-trzeci-pacjent-nie-przychodzi-na-umowiona-wizyte)
- [EFL Raport 2023](https://efl.pl/wp-content/uploads/2023/10/EFL_Raport_2023.pdf)
- [Spider's Web, Ile systemów ma twoja firma (2026, artykuł sponsorowany)](https://spidersweb.pl/2026/05/ile-systemow-ma-twoja-firma.html)
- [Gemius, E-commerce w Polsce 2024](https://gemius.com/blog/foreign-purchases-used-products-and-blik-payments-the-report-ecommerce-in-poland-2024/)
- [KSeF, etapy wdrożenia](https://ksef.podatki.gov.pl/etapy-wdrozenia-ksef)
- [podatki.gov.pl, ostatni etap KSeF od 1 stycznia 2027](https://www.podatki.gov.pl/aktualnosci/ostatni-etap-wdrozenia-ksef-zmiany-od-1-stycznia-2027-r)
- [gov.pl, AI Act: co się zmieniło 2 sierpnia 2026](https://www.gov.pl/web/cyfryzacja/ai-act--co-sie-zmienilo-2-sierpnia-2026-roku)
- [Grant Thornton, AI Act od 2 sierpnia 2026](https://grantthornton.pl/publikacja/ai-act-od-2-sierpnia-2026-r-jak-przygotowac-firme-do-nowych-obowiazkow/)
- [Fakturownia API](https://fakturownia.pl/api), [dokumentacja na GitHubie](https://github.com/fakturownia/API)
- [Base.com, integracja z Subiekt nexo](https://base.com/pl-PL/pomoc/wiedza/base-bridge-polaczenie-z-subiekt-nexo/)
- [Comarch Optima, eksport i import dokumentów](https://pomoc.comarch.pl/optima/pl/2026/dokumentacja/eksport-dokumentow-do-systemu-comarch-edi/)

UE i świat:
- [Eurostat, AI w firmach UE 2024](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20250123-3), [Eurostat 2025](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20251211-2)
- [trade.gov.pl, AI w UE: liderzy i maruderzy](https://trade.gov.pl/en/news/artificial-intelligence-in-the-european-union-leaders-and-outsiders)
- [Harvard Business Review, The Short Life of Online Sales Leads (2011)](https://hbr.org/2011/03/the-short-life-of-online-sales-leads)
- [Workato, lead response study](https://workato.com/the-connector/lead-response-time-study)
- [Velocify, Ultimate Contact Strategy](https://www.slideshare.net/slideshow/velocify-ultimatecontactstrategyinfographic/25970182)
- [Salesforce, State of Sales (2023)](https://www.salesforce.com/news/stories/sales-research-2023/)
- [HubSpot, customer responsiveness](https://blog.hubspot.com/service/customer-responsiveness)
- [Zapier, State of Business Automation](https://zapier.com/blog/state-of-business-automation-2024/)
- [Asana, Anatomy of Work Index](https://asana.com/resources/anatomy-of-work-index)
- [McKinsey, The social economy (2012)](https://www.mckinsey.com/industries/technology-media-and-telecommunications/our-insights/the-social-economy)
- [McKinsey, The economic potential of generative AI (2023)](https://www.mckinsey.com/capabilities/mckinsey-digital/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier)
- [NBER, Generative AI at Work (2023)](https://www.nber.org/papers/w31161)
- [Microsoft i LinkedIn, Work Trend Index 2024](https://news.microsoft.com/source/2024/05/08/microsoft-and-linkedin-release-the-2024-work-trend-index-on-the-state-of-ai-at-work/)
- [Fortune o raporcie MIT NANDA (2025)](https://fortune.com/2025/08/18/mit-report-95-percent-generative-ai-pilots-at-companies-failing-cfo/)
- [Bottomline o Ardent Partners ePayables 2024](https://www.bottomline.com/resources/blog/hidden-and-not-so-hidden-costs-of-manual-accounts-payable)
- [Panko, Thinking is Bad (błędy w arkuszach)](https://arxiv.org/pdf/0801.3114)
- [BMJ Open 2016, powiadomienia cyfrowe a frekwencja](https://pubmed.ncbi.nlm.nih.gov/27798006/)
- [Przegląd systematyczny 2011, SMS i telefon a nieobecności](https://pmc.ncbi.nlm.nih.gov/articles/PMC3188816/)
- [ClickPost, statystyki WISMO](https://www.clickpost.ai/en-us/blog/wismo-statistics), [Ship24 o wiarygodności statystyk WISMO](https://www.ship24.com/blog/why-common-wismo-statistics-are-hard-to-verify)
- [Cottrill Research, czas na szukanie informacji](https://cottrillresearch.com/various-survey-statistics-workers-spend-too-much-time-searching-for-information/)

Uwagi o jakości źródeł:
- Część liczb (Zapier, Asana, HubSpot, Salesforce, Booksy, ZnanyLekarz, WISMO) pochodzi od firm sprzedających oprogramowanie. Są użyteczne jako orientacja, ale nie są niezależnymi badaniami.
- Linki do Zapier "2024" prowadzą do strony, która w momencie sprawdzania zawierała dane z edycji 2021; cytujemy je jako 2021.
- Dane o czasie odpowiedzi na leady (HBR 2011, InsideSales 2007, Velocify 2012) są stare, ale to nadal najczęściej cytowane badania tego zjawiska.
- Nie udało się znaleźć wiarygodnego polskiego badania z odsetkiem firm "prowadzonych w Excelu"; nie należy podawać takiej liczby.
