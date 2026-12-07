# Baza wiedzy: dlaczego szybka, dobrze zrobiona strona daje więcej klientów

Data zebrania: 6.12.2026. Źródła sprawdzane przez otwarcie strony źródła (WebFetch), nie tylko z wyników wyszukiwania.

## Wstęp i zasady

Ten plik zbiera fakty do boksów na stronie sprzedażowej i do wpisów na blog. Zasada projektu: na stronie tylko liczby ze sprawdzonych źródeł. Każdy fakt ma identyfikator (np. SZY-1), żeby w kodzie strony i we wpisach dało się wskazać, skąd pochodzi liczba.

Oceny pewności:

- **pewne** - otwarte źródło pierwotne (raport, oficjalny blog, publikacja, strona wydawcy badania), liczba zgodna z oryginałem. Można używać na stronie, zawsze z krótkim źródłem i rokiem.
- **pewne, starsze** - jak wyżej, ale dane sprzed ok. 2018 r. Używać tylko z rokiem i z wyczuciem (internet i telefony się zmieniły). Przy każdym takim fakcie jest ocena, czy nadal warto.
- **do sprawdzenia** - oryginał był niedostępny (płatny dostęp, usunięta strona, nieczytelny PDF) albo liczbę widać tylko w relacjach innych serwisów. Nie używać na stronie, dopóki ktoś nie przeczyta oryginału.

Ważne zastrzeżenia ogólne:

- Większość badań pochodzi z USA. Przy każdym fakcie jest region. Polskich danych o zachowaniu klientów biur nieruchomości jest mało.
- Część badań zlecają firmy, które na temacie zarabiają (Google, Meta, Ahrefs, BrightLocal, Unbounce). To zaznaczono w uwagach. Nie znaczy to, że dane są złe, ale warto to wiedzieć.
- Wiele wyników to korelacje (coś idzie w parze z czymś), a nie dowód przyczyny. Na stronie lepiej pisać "strony szybsze mają więcej zapytań" niż "przyspieszenie da Ci X% więcej klientów".
- Nie udało się odczytać pełnych PDF-ów: raportu Deloitte "Milliseconds Make Millions", publikacji GUS 2025/2026 i raportów Otodom (pliki binarne). Liczby z nich wzięto z oficjalnych stron HTML tych samych wydawców.
- Serwis Think with Google został przeniesiony i większość starych artykułów z danymi zniknęła (przekierowania na stronę główną). Dlatego część popularnych statystyk Google trafiła do "do sprawdzenia" albo do ostrzeżeń.

---

## 1. Szybkość ładowania a porzucenie strony i zgłoszenia (SZY)

### SZY-1. Ponad połowa wizyt na telefonie przepada, gdy strona ładuje się dłużej niż 3 sekundy
- **Liczba:** 53% wizyt na stronach mobilnych jest według Google "likely to be abandoned" (prawdopodobnie porzucanych), gdy strona ładuje się dłużej niż 3 s.
- **Źródło:** Google (DoubleClick for Publishers), wpis "The need for mobile speed", 8.09.2016, autorzy Alex Shellhammer i Juliette Neel.
- **Link:** https://blog.google/products/admanager/the-need-for-mobile-speed/
- **Region i próba:** świat; zagregowane, zanonimizowane dane Google Analytics z 3,7 tys. stron mobilnych, marzec 2016.
- **Pewność:** pewne, starsze.
- **Uwagi:** To dane z czasów 3G (w tym samym wpisie średni czas ładowania strony mobilnej to 19 s na 3G). Google powtarzał tę liczbę jeszcze w 2018 r. (blog Chrome Developers, Addy Osmani i Ilya Grigorik: https://developer.chrome.com/blog/search-ads-speed). Liczba jest prawdziwa, ale trzeba ją podawać jako "dane Google z 2016 r." i jako "wizyt", nie "użytkowników". Nadal warto jej używać jako ilustracji, bo mechanizm (zniecierpliwienie na telefonie) się nie zmienił, ale bez sugerowania, że to pomiar z 2026 r.

### SZY-2. 0,1 sekundy szybciej na telefonie = więcej wysłanych formularzy
- **Liczba:** przy poprawie szybkości strony mobilnej o 0,1 s: konwersja w handlu +8,4%, w turystyce +10,1%. Na stronach zbierających zapytania (lead generation): przejście ze strony głównej do 1. kroku formularza +5,5%, z 1. kroku formularza do wysłania +21,6%, odsłony +7%. Deloitte podaje też, że współczynnik odrzuceń na stronach informacyjnych serwisów lead generation poprawił się o 8,3%.
- **Źródło:** Deloitte Ireland (Deloitte Digital) i agencja 55 (Fifty-Five), na zlecenie Google, raport "Milliseconds Make Millions", 2020 (strona Deloitte z 24.03.2020); omówienie na web.dev (Google).
- **Link:** https://www.deloitte.com/ie/en/services/consulting/research/milliseconds-make-millions.html oraz https://web.dev/case-studies/milliseconds-make-millions
- **Region i próba:** Europa i USA; 37 dużych marek (handel, turystyka, luksus, lead generation); ponad 30 mln sesji; pomiar co godzinę przez 30 dni pod koniec 2019 r.
- **Pewność:** pewne.
- **Uwagi:** Badanie zlecone przez Google. To analiza naturalnych wahań szybkości (korelacja), nie eksperyment. Dotyczy dużych marek, nie małych firm. Pełny PDF był nieczytelny, liczby z web.dev i strony Deloitte (są zgodne).

### SZY-3. Strona B2B ładująca się w 1 s ma ok. 3 razy wyższą konwersję niż ładująca się w 5 s
- **Liczba:** strony B2B zbierające zapytania: przy ładowaniu w 1 s współczynnik konwersji ok. 3x wyższy niż przy 5 s i ok. 5x wyższy niż przy 10 s. Największy spadek w pierwszych sekundach.
- **Źródło:** Portent (agencja marketingowa), Michael Wiegand, "Site Speed is (Still) Impacting Your Conversion Rate", 20.04.2022.
- **Link:** https://www.portent.com/blog/analytics/research-site-speed-hurting-everyones-revenue.htm
- **Region i próba:** region nie podany (agencja z USA); ponad 100 mln odsłon z 20 serwisów (14 B2B lead generation, 6 sklepów), 30 dni; szybkość z próbki 5,6 mln sesji.
- **Pewność:** pewne (z uwagami).
- **Uwagi:** Artykuł nie mówi, którą miarę szybkości użyto, a w części o sklepach ma wewnętrzne niespójności w liczbach. Korelacja. Na stronie lepiej "nawet 3 razy więcej zapytań" z dopiskiem "Portent, 2022, 14 serwisów B2B".

### SZY-4. Google oficjalnie używa szybkości i wygody strony (Core Web Vitals) w rankingu
- **Liczba / teza:** Google pisze wprost: "Core Web Vitals are used by our ranking systems." Jednocześnie podkreśla, że nie ma jednego sygnału, a trafność treści jest ważniejsza; doświadczenie strony ma największe znaczenie, gdy wiele stron ma podobną treść.
- **Źródło:** Google Search Central, "Understanding page experience in Google Search results" (dokumentacja, stan na 12.2026) oraz wpis "Evaluating page experience for a better web", 28.05.2020, Sowmya Subramanian; wdrożenie globalne od czerwca 2021.
- **Link:** https://developers.google.com/search/docs/appearance/page-experience oraz https://developers.google.com/search/blog/2020/05/evaluating-page-experience
- **Region i próba:** cały świat (zasada działania wyszukiwarki).
- **Pewność:** pewne.
- **Uwagi:** Nie przesadzać: szybkość nie wyprzedzi słabej treści. Uczciwy przekaz: "szybkość pomaga, gdy konkurencja ma podobną ofertę".

### SZY-5. Szybkość jest czynnikiem rankingu w wyszukiwaniu na telefonie od 2018 r.
- **Teza:** Od lipca 2018 r. szybkość strony jest czynnikiem rankingu w wyszukiwaniu mobilnym. Według Google dotyczy to głównie najwolniejszych stron i małej części zapytań; wolna strona z bardzo dobrą treścią nadal może być wysoko.
- **Źródło:** Google Search Central Blog, "Using page speed in mobile search ranking", 17.01.2018, Zhiheng Wang i Doantam Phan; aktualizacja 9.07.2018 o wdrożeniu.
- **Link:** https://developers.google.com/search/blog/2018/01/using-page-speed-in-mobile-search
- **Region i próba:** świat.
- **Pewność:** pewne.

### SZY-6. Ponad połowa stron na telefonach nie spełnia norm szybkości Google
- **Liczba:** dobre Core Web Vitals ma 48% stron na telefonach (2025), wobec 44% (2024), 36% (2023), 31% (2022). Na komputerach 56%. Dobry czas wyświetlenia głównej treści (LCP poniżej 2,5 s) ma 62% stron mobilnych.
- **Źródło:** HTTP Archive, Web Almanac 2025, rozdział "Performance"; opublikowano 15.01.2026, aktualizacja 5.05.2026.
- **Link:** https://almanac.httparchive.org/en/2025/performance
- **Region i próba:** świat; dane z HTTP Archive i Chrome UX Report (rzeczywiste pomiary z przeglądarek Chrome), pomiary z lipca 2025.
- **Pewność:** pewne.
- **Uwagi:** Dobry argument sprzedażowy: szybka strona to wciąż przewaga, bo większość konkurencji jej nie ma.

### SZY-7. Przykłady firm: szybsza strona, więcej sprzedaży
- **Liczba:** Vodafone (Włochy): LCP lepszy o 31%, sprzedaż +8%. Agrofy Market: LCP lepszy o 70%, porzucenia podczas ładowania -76%. Lazada: LCP 3x lepszy, konwersja mobilna +16,9%. (Lista kilkunastu przypadków.)
- **Źródło:** web.dev (Google), "The business impact of Core Web Vitals", strona bez daty, aktualizowana.
- **Link:** https://web.dev/case-studies/vitals-business-impact
- **Region i próba:** pojedyncze firmy z różnych krajów, opisane przez Google.
- **Pewność:** pewne.
- **Uwagi:** To wybrane historie sukcesu, nie średnia rynkowa. Do bloga tak, do boksu raczej nie.

### SZY-8. Trzy progi cierpliwości: 0,1 s, 1 s i 10 s
- **Teza:** 0,1 s to granica odczucia natychmiastowej reakcji; 1 s to granica, przy której człowiek nie traci toku myśli; 10 s to granica utrzymania uwagi, potem ludzie zajmują się czymś innym.
- **Źródło:** Nielsen Norman Group, Jakob Nielsen, "Response Times: The 3 Important Limits", 1993, aktualizacja 2014.
- **Link:** https://www.nngroup.com/articles/response-times-3-important-limits/
- **Region i próba:** zasady oparte na badaniach percepcji, bez konkretnej próby.
- **Pewność:** pewne, starsze.
- **Uwagi:** Mimo wieku nadal powszechnie używane, bo opisują ludzką percepcję, nie technologię. Dobre do bloga.

### SZY-9. Wzrost odrzuceń przy wydłużeniu ładowania z 1 do 3 s o 32%
- **Liczba:** prawdopodobieństwo odrzucenia rośnie o 32% przy wydłużeniu ładowania z 1 do 3 s (i dalej 90% przy 5 s, 106% przy 6 s, 123% przy 10 s).
- **Źródło:** przypisywane Google/SOASTA Research, 2017 (artykuł Daniela Ana na Think with Google).
- **Link:** oryginał https://www.thinkwithgoogle.com/marketing-strategies/app-and-mobile/mobile-site-load-time-statistics/ przekierowuje dziś na stronę główną Google, pliki PDF nieczytelne.
- **Pewność:** do sprawdzenia.
- **Uwagi:** Liczba jest cytowana m.in. w raporcie Deloitte (SZY-2), ale oryginału nie dało się dziś otworzyć. Nie używać na stronie.

### SZY-10. Akamai: 100 ms opóźnienia = do 7% mniej konwersji
- **Liczba:** opóźnienie 100 ms obniża konwersję "nawet o 7%"; opóźnienie 2 s zwiększa odrzucenia do 103%.
- **Źródło:** Akamai (dane SOASTA), "State of Online Retail Performance", wiosna 2017.
- **Link:** https://www.akamai.com/newsroom/press-release/akamai-releases-spring-2017-state-of-online-retail-performance-report (strona otwiera się bez treści komunikatu).
- **Pewność:** do sprawdzenia, starsze.
- **Uwagi:** Treści komunikatu nie udało się odczytać. Według relacji to wartość maksymalna ("do"), dotycząca głównie telefonów w sklepach internetowych. Patrz ostrzeżenia.

---

## 2. Pierwsze wrażenie i wiarygodność (WRA)

### WRA-1. Ocena wyglądu strony zapada w 17-50 milisekund
- **Liczba:** ludzie wyrabiają sobie zdanie o estetyce strony w 17-50 ms (mrugnięcie trwa 100-400 ms). Najlepiej oceniane są strony proste (mała złożoność wizualna) i "typowe" dla swojej branży (wysoka prototypowość).
- **Źródło:** Google Research Blog, Javier Bargas-Avila, "Users love simple and familiar designs", 29.08.2012; publikacja: Tuch, Presslaber, Stöcklin, Opwis, Bargas-Avila, International Journal of Human-Computer Studies 70(11), 2012.
- **Link:** https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/ oraz https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/
- **Region i próba:** badanie laboratoryjne; 119 zrzutów ekranu prawdziwych stron; czasy pokazu 50/500/1000 ms (badanie 1) i 17/33/50 ms (badanie 2); liczby uczestników nie podano w streszczeniu.
- **Pewność:** pewne, starsze.
- **Uwagi:** Mechanizm (szybka ocena "na oko") jest stały, więc warto używać, z rokiem. Wniosek praktyczny dla biura nieruchomości: prosty, przejrzysty układ podobny do tego, czego ludzie oczekują od strony biura.

### WRA-2. "Masz 50 milisekund na dobre pierwsze wrażenie"
- **Teza:** atrakcyjność wizualna strony da się ocenić w ok. 50 ms.
- **Źródło:** Lindgaard, Fernandes, Dudek, Brown, "Attention web designers: You have 50 milliseconds to make a good first impression!", Behaviour & Information Technology 25(2), s. 115-126, 2006.
- **Link:** https://doi.org/10.1080/01449290500330448 (dane bibliograficzne potwierdzone w Crossref: https://api.crossref.org/works/10.1080/01449290500330448)
- **Region i próba:** Kanada (Carleton University), badanie laboratoryjne.
- **Pewność:** pewne, starsze (tytuł i dane publikacji potwierdzone; streszczenia nie udało się otworzyć, wydawca blokuje).
- **Uwagi:** Badanie dotyczy atrakcyjności wizualnej, nie "wiarygodności firmy". Nowsze badanie WRA-1 potwierdza i zaostrza wynik, więc na stronie lepiej cytować WRA-1.

### WRA-3. Stanford: 10 zasad wiarygodnej strony
- **Teza:** wiarygodność strony budują m.in.: pokazanie, że stoi za nią prawdziwa firma; łatwy kontakt; profesjonalny wygląd; łatwość użycia; aktualne treści; brak błędów, nawet drobnych; umiar w reklamach.
- **Źródło:** Stanford Persuasive Technology Lab, B.J. Fogg, "Stanford Guidelines for Web Credibility", 2002 (oparte na 3 latach badań z udziałem ponad 4500 osób).
- **Link:** https://credibility.stanford.edu/guidelines/index.html
- **Region i próba:** USA; zbiorczo ponad 4500 osób w kilku badaniach (1999-2002).
- **Pewność:** pewne, starsze.
- **Uwagi:** Wskazówki jakościowe, bez jednej liczby. Nadal trafne i dobre do bloga oraz do listy "co ma Twoja nowa strona". Uwaga: popularne "75% ludzi ocenia firmę po wyglądzie strony (Stanford)" nie ma źródła, patrz ostrzeżenia.

### WRA-4. Stanford 2002: prawie połowa ocen wiarygodności dotyczyła wyglądu
- **Liczba:** 46,1% uczestników komentowało wygląd (design) przy ocenie wiarygodności.
- **Źródło:** Fogg i in., "How Do People Evaluate a Web Site's Credibility?", Stanford PTL i Consumer WebWatch, 2002.
- **Link:** https://advocacy.consumerreports.org/research/how-do-people-evaluate-a-web-sites-credibility (strona zablokowana dla automatu, 403)
- **Region i próba:** USA, 2684 osoby rekrutowane przez organizacje charytatywne (próba niereprezentatywna).
- **Pewność:** do sprawdzenia, starsze.
- **Uwagi:** Liczba 46,1% widoczna tylko w relacjach prasowych z 2002 r.

---

## 3. Telefony i zachowania lokalne (MOB)

### MOB-1. Na świecie 61% ruchu w internecie to telefony
- **Liczba:** listopad 2026: telefony 60,9%, komputery 37,52%, tablety 1,58%.
- **Źródło:** StatCounter Global Stats, "Desktop vs Mobile vs Tablet Market Share Worldwide".
- **Link:** https://gs.statcounter.com/platform-market-share/desktop-mobile-tablet/worldwide
- **Region i próba:** świat; ruch na stronach mierzonych kodem StatCounter (nie liczba osób).
- **Pewność:** pewne.
- **Uwagi:** Wartość zmienia się co miesiąc; na stronie podawać miesiąc i rok.

### MOB-2. W Polsce ruch dzieli się prawie po równo, z przewagą komputerów
- **Liczba:** listopad 2026, Polska: komputery 56,82%, telefony 42,52%, tablety 0,65%.
- **Źródło:** StatCounter Global Stats, "Desktop vs Mobile vs Tablet Market Share Poland".
- **Link:** https://gs.statcounter.com/platform-market-share/desktop-mobile-tablet/poland
- **Region i próba:** Polska; ruch na stronach mierzonych przez StatCounter.
- **Pewność:** pewne.
- **Uwagi:** To miara ruchu, nie ludzi, i zależy od tego, jakie strony mierzy StatCounter. Nie pisać "w Polsce większość ruchu to telefony" na podstawie StatCounter, bo w listopadzie 2026 tak nie było. Lepszy argument dla Polski to MOB-3 (prawie wszyscy mają internet w telefonie).

### MOB-3. 87% Polaków korzysta z internetu przez smartfon
- **Liczba:** 87,3% osób w wieku 16-74 lata łączy się z internetem przez smartfon (laptop 56,9%, komputer stacjonarny 19,4%, tablet 16,2%). Prawie 85% korzysta z internetu codziennie lub prawie codziennie.
- **Źródło:** GUS, komunikat "Polacy online niemal bez przerwy. Tak korzystamy z Internetu", 5.12.2025 (dane za 2025 r.).
- **Link:** https://stat.gov.pl/dla-mediow/informacje-prasowe/polacy-online-niemal-bez-przerwy-tak-korzystamy-z-internetu,44,1.html
- **Region i próba:** Polska, osoby 16-74 lata, badanie GUS wykorzystania ICT w gospodarstwach domowych (liczebności próby komunikat nie podaje).
- **Pewność:** pewne.
- **Uwagi:** Najmocniejszy polski argument za stroną dopasowaną do telefonu.

### MOB-4. Google ocenia stronę po jej wersji na telefon
- **Teza:** od 31.10.2023 Google zakończył przejście na indeksowanie mobilne: indeksuje przede wszystkim wersję strony na telefon, więc ona musi być tak samo kompletna jak wersja na komputer.
- **Źródło:** Google Search Central Blog, "Mobile-first indexing has landed", 31.10.2023, John Mueller i Nir Kalush.
- **Link:** https://developers.google.com/search/blog/2023/10/mobile-first-is-here
- **Region i próba:** świat.
- **Pewność:** pewne.

### MOB-5. 83% wejść na strony docelowe to telefony
- **Liczba:** telefony to 83% wizyt na stronach docelowych (landing pages), ale komputery konwertują średnio o 8% lepiej. Mediana konwersji wszystkich branż: 6,6%.
- **Źródło:** Unbounce, "2024 Conversion Benchmark Report".
- **Link:** https://unbounce.com/conversion-benchmark-report/
- **Region i próba:** klienci Unbounce, głównie anglojęzyczni; ponad 41 tys. stron, 464 mln unikalnych odwiedzających, 57 mln konwersji.
- **Pewność:** pewne.
- **Uwagi:** Firma sprzedaje narzędzie do stron docelowych. Dotyczy stron reklamowych, nie całych stron firmowych.

### MOB-6. Przy wyborze lokalnej firmy liczą się dane kontaktowe i godziny otwarcia
- **Liczba:** 85% badanych uważa dane kontaktowe i godziny za ważne (46% za bardzo ważne), wyżej niż cenę czy odległość. 67% często lub zawsze sprawdza opinie, 56% porównuje informacje o firmie z innymi źródłami, 79% używa kilku serwisów, tylko 30% decyduje po sprawdzeniu jednej firmy. 40% aktywnie używa generatywnej AI w wyszukiwaniu, a ChatGPT jest domyślną wyszukiwarką dla 5% (10% w pokoleniu Z).
- **Źródło:** BrightLocal, "Consumer Search Behavior: Where Are Your Customers?", 29.04.2025, Sammy Paget.
- **Link:** https://www.brightlocal.com/research/consumer-search-behavior/
- **Region i próba:** USA, 1000 dorosłych, panel SurveyMonkey.
- **Pewność:** pewne.
- **Uwagi:** BrightLocal sprzedaje narzędzia do lokalnego SEO.

### MOB-7. 76% osób szukających czegoś w pobliżu odwiedza firmę w ciągu doby
- **Liczba:** 76% osób, które szukają na smartfonie czegoś w pobliżu, odwiedza firmę w ciągu doby; 28% takich wyszukiwań kończy się zakupem.
- **Źródło:** przypisywane Google (badanie z Purchased, 2016).
- **Link:** strony Think with Google z tą liczbą przekierowują dziś na stronę główną.
- **Region i próba:** wg relacji: USA, 1000 użytkowników smartfonów, I kw. 2016.
- **Pewność:** do sprawdzenia, starsze.
- **Uwagi:** Nie mylić ze starszą liczbą Google z 2014 r. (50% w ciągu doby). Dotyczy sklepów i lokali, a nie usług typu biuro nieruchomości.

---

## 4. Szybka odpowiedź na zgłoszenie (ODP)

### ODP-1. Kontakt w ciągu godziny: prawie 7 razy większa szansa na rozmowę z decydentem
- **Liczba:** firmy, które próbowały skontaktować się z klientem w ciągu godziny, miały prawie 7 razy większą szansę na "kwalifikację" (rozmowę z osobą decyzyjną) niż te, które zrobiły to godzinę później, i ponad 60 razy większą niż te, które czekały 24 h lub dłużej. W teście 2241 firm z USA 37% odpowiedziało w ciągu godziny, 16% w 1-24 h, 24% po ponad dobie, 23% wcale; średni czas odpowiedzi 42 h.
- **Źródło:** Harvard Business Review, James B. Oldroyd, Kristina McElheran, David Elkington, "The Short Life of Online Sales Leads", marzec 2011.
- **Link:** https://hbr.org/2011/03/the-short-life-of-online-sales-leads (płatny dostęp); liczby z cytatu w artykule SmartCompany z 1.07.2011: https://www.smartcompany.com.au/marketing/20110704-are-you-letting-online-leads-go-cold/
- **Region i próba:** USA; test 2241 firm (jedno zgłoszenie testowe przez stronę); osobno analiza 1,25 mln zapytań w 29 firmach B2C i 13 B2B.
- **Pewność:** do sprawdzenia, starsze.
- **Uwagi:** Autorzy i data potwierdzone na stronie HBR, ale same liczby widać tylko w cytatach. To najlepsze znane badanie tematu, więc warto zdobyć dostęp do HBR i potwierdzić. Częsty błąd: "7 razy większa szansa na sprzedaż" (w badaniu chodzi o kwalifikację, nie o sprzedaż).

### ODP-2. Tylko 7% firm odpisało w 5 minut, 55% nie odpisało wcale
- **Liczba:** z 433 firm tylko 7% odpowiedziało na zapytanie z formularza w ciągu 5 minut; 55% nie odpowiedziało w ciągu 5 dni roboczych.
- **Źródło:** Drift, badanie "tajemniczego klienta", 27.02.2017 (opublikowane ponownie na stronie Salesloft).
- **Link:** https://www.salesloft.com/resources/blog/lead-response-survey
- **Region i próba:** 433 firmy B2B SaaS (głównie USA), wysłane formularze, prośby o demo i zapytania sprzedażowe.
- **Pewność:** pewne, starsze (2017).
- **Uwagi:** Branża oprogramowania, nie usługi lokalne. Do bloga jako tło; dla nieruchomości lepsze jest NIE-1.

### ODP-3. Badanie "Lead Response Management" (kontakt w 5 minut)
- **Liczba:** szansa na kontakt z klientem przy telefonie w 5 minut zamiast 30 minut rośnie 100 razy, szansa na kwalifikację 21 razy.
- **Źródło:** InsideSales.com i James Oldroyd (wtedy MIT), "Lead Response Management Study", 2007. Na blogu InsideSales z 6.11.2009 współautorzy sami zastrzegają, że liczby dotyczą kontaktu i umówienia rozmowy, a nie sprzedaży.
- **Link:** https://www.insidesales.com/rethinking-our-lrm-study-about-lead-response-management/ (oryginalny PDF z leadresponsemanagement.org niedostępny)
- **Region i próba:** wg relacji USA, ok. 100 tys. prób telefonicznych do 15 tys. zapytań w 3 lata; dane jednej firmy, praca nierecenzowana.
- **Pewność:** do sprawdzenia, starsze.
- **Uwagi:** Patrz ostrzeżenia. Nie używać na stronie.

### ODP-4. Klienci oczekują "natychmiastowej" odpowiedzi
- **Liczba:** 90% klientów ocenia "natychmiastową" odpowiedź na pytanie do obsługi klienta jako ważną lub bardzo ważną; 60% rozumie "natychmiast" jako 10 minut lub mniej.
- **Źródło:** HubSpot Research, ankieta konsumencka 2018, cytowana w "Annual State of Service Report 2022".
- **Link:** nie znaleziono strony z metodologią.
- **Pewność:** do sprawdzenia, starsze.
- **Uwagi:** Brak opisu próby. Dotyczy pytań do obsługi klienta, nie zapytań sprzedażowych.

---

## 5. Wyszukiwanie przez AI (AI)

### AI-1. 44% dorosłych Amerykanów używało ChatGPT, połowa używa czatów AI
- **Liczba:** odsetek dorosłych w USA, którzy kiedykolwiek używali ChatGPT: 18% (2023), 23% (2024), 34% (2025), 44% (2026). Z czatów AI (ChatGPT, Gemini, Copilot) korzysta 49% dorosłych (2026), wobec 33% w 2024 r.
- **Źródło:** Pew Research Center, raport "Americans and AI 2026: Chatbots, Smart Devices and Views on Impact" (wykres i krótki tekst "About half of U.S. adults now use AI chatbots, up from a third in 2024", czerwiec 2026).
- **Link:** https://www.pewresearch.org/chart/the-share-of-americans-who-say-they-use-chatgpt-has-more-than-doubled-since-2023/ oraz https://www.pewresearch.org/?p=303574
- **Region i próba:** USA, ankieta dorosłych 17-23.02.2026 (wielkości próby nie podano na tych stronach; Pew używa reprezentatywnego panelu ATP).
- **Pewność:** pewne.
- **Uwagi:** Pytanie z 2024 r. zadano tylko osobom, które słyszały o czatach, więc porównanie 33% z 49% jest przybliżone.

### AI-2. Co czwarty Amerykanin uczy się czegoś nowego z ChatGPT
- **Liczba:** 2025: 34% dorosłych w USA używało ChatGPT (58% poniżej 30 lat, 10% powyżej 65 lat); 26% używało go, żeby dowiedzieć się czegoś nowego, 28% pracujących do pracy, 22% dla rozrywki.
- **Źródło:** Pew Research Center, Olivia Sidoti i Colleen McClain, "34% of U.S. adults have used ChatGPT, about double the share in 2023", 25.06.2025.
- **Link:** https://www.pewresearch.org/short-reads/2025/06/25/34-of-us-adults-have-used-chatgpt-about-double-the-share-in-2023/
- **Region i próba:** USA, 5123 dorosłych, 24.02-2.03.2025, panel ATP ważony do populacji.
- **Pewność:** pewne.

### AI-3. ChatGPT ma ponad 900 mln użytkowników tygodniowo
- **Liczba:** ponad 900 mln aktywnych użytkowników tygodniowo i ponad 50 mln płacących subskrybentów (luty 2026). Wcześniej 700 mln (wrzesień 2025).
- **Źródło:** OpenAI, "Scaling AI for everyone", 27.02.2026.
- **Link:** https://openai.com/index/scaling-ai-for-everyone/
- **Region i próba:** świat; deklaracja firmy.
- **Pewność:** pewne (jako deklaracja OpenAI, nieaudytowana niezależnie).

### AI-4. Do czego ludzie używają ChatGPT
- **Liczba:** trzy czwarte rozmów to praktyczne porady, szukanie informacji i pisanie; ok. 70% użycia nie jest związane z pracą; ok. 49% wiadomości to pytania ("Asking").
- **Źródło:** OpenAI i David Deming (Harvard), "How people are using ChatGPT", 15.09.2025; NBER Working Paper nr 34255.
- **Link:** https://openai.com/index/how-people-are-using-chatgpt/
- **Region i próba:** świat; 1,5 mln rozmów analizowanych automatycznie.
- **Pewność:** pewne.
- **Uwagi:** Badanie prowadzone przez samego producenta.

### AI-5. Gdy Google pokazuje podsumowanie AI, ludzie klikają prawie o połowę rzadziej
- **Liczba:** przy podsumowaniu AI użytkownicy klikali w zwykły wynik w 8% wizyt, bez podsumowania w 15%. W link wewnątrz podsumowania kliknięto w 1% wizyt. Sesję kończyło 26% wizyt z podsumowaniem wobec 16% bez. Podsumowanie AI pojawiło się w 18% wyszukiwań.
- **Źródło:** Pew Research Center, Athena Chapekis i Anna Lieb, "Google users are less likely to click on links when an AI summary appears in the results", 22.07.2025.
- **Link:** https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/
- **Region i próba:** USA, 900 dorosłych z panelu KnowledgePanel Digital, rzeczywista historia przeglądania z marca 2025, 68 879 wyszukiwań w Google.
- **Pewność:** pewne.
- **Uwagi:** Niezależny ośrodek, pomiar zachowania (nie deklaracje). Bardzo mocne źródło.

### AI-6. Podsumowania AI obniżają klikalność pierwszego wyniku o 58%
- **Liczba:** gdy jest podsumowanie AI, pierwszy wynik ma średnio o 58% niższy CTR (pozycja 2: -50,8%, pozycja 10: -19,4%).
- **Źródło:** Ahrefs, Ryan Law, "Update: AI Overviews Reduce Clicks by 58%", 4.02.2026.
- **Link:** https://ahrefs.com/blog/ai-overviews-reduce-clicks-update/
- **Region i próba:** 300 tys. słów kluczowych (150 tys. z podsumowaniem AI, 150 tys. bez), dane Google Search Console, grudzień 2023 vs grudzień 2025, tylko komputery.
- **Pewność:** pewne.
- **Uwagi:** Korelacja oparta na prognozie. Ahrefs sprzedaje narzędzia SEO. Poprzednia wersja badania (2025) podawała 34,5%, jest nieaktualna.

### AI-7. Bycie cytowanym w podsumowaniu AI idzie w parze z ponad 2 razy większą liczbą kliknięć
- **Liczba:** marka cytowana w podsumowaniu AI dostaje o 120% więcej kliknięć organicznych na wyświetlenie niż niecytowana. Nadal ma o 38% mniej kliknięć niż przy zapytaniach bez podsumowania AI (zapytania informacyjne).
- **Źródło:** Seer Interactive, "AIO Impact on Google CTR: 2026 Update", 24.04.2026 (Tracy McDonald, Hannah Cooley, Marketa Williams).
- **Link:** https://seerinteractive.com/insights/aio-impact-on-google-ctr-2026-update
- **Region i próba:** 53 marki (klienci agencji), 5,47 mln zapytań, 2,43 mld wyświetleń, styczeń 2025 - luty 2026.
- **Pewność:** pewne.
- **Uwagi:** Autorzy sami piszą, że to nie dowód przyczyny (silniejsze marki częściej są cytowane). Agencja SEO.

### AI-8. Tylko ok. 38% cytowań w podsumowaniach AI pochodzi z top 10 Google
- **Liczba:** 37,9% adresów cytowanych w podsumowaniach AI jest też w pierwszej dziesiątce wyników (lipiec 2025: ok. 76%).
- **Źródło:** Ahrefs, Louise Linehan, "Update: 38% of AI Overview Citations Pull From The Top 10", 2.03.2026.
- **Link:** https://ahrefs.com/blog/ai-overview-citations-top-10/
- **Region i próba:** 863 tys. wyników wyszukiwania, 4 mln adresów z podsumowań AI (Ahrefs Brand Radar).
- **Pewność:** pewne.
- **Uwagi:** Wniosek dla małej firmy: do odpowiedzi AI można trafić także bez pierwszego miejsca w Google, jeśli strona dobrze odpowiada na konkretne pytania. Stare "76%" jest nieaktualne.

### AI-9. Ok. 60% wyszukiwań w Google kończy się bez kliknięcia
- **Liczba:** 2024: 58,5% wyszukiwań w USA i 59,7% w UE bez kliknięcia; na 1000 wyszukiwań do otwartego internetu trafia 360 kliknięć w USA i 374 w UE.
- **Źródło:** SparkToro, Rand Fishkin, "2024 Zero-Click Search Study", 2.07.2024.
- **Link:** https://sparktoro.com/blog/2024-zero-click-search-study-for-every-1000-us-google-searches-only-374-clicks-go-to-the-open-web-in-the-eu-its-360/
- **Region i próba:** USA i UE; panel Datos (firma Semrush), dziesiątki milionów urządzeń; dane 09.2022-05.2024 (telefony od 01.2024), bez iPhone'ów.
- **Pewność:** pewne.
- **Uwagi:** Dane sprzed szerokiego wejścia podsumowań AI w UE. Wniosek: liczy się też to, co klient widzi w samym Google (wizytówka, opinie, fragmenty strony).

### AI-10. 45% konsumentów pytało AI o polecenie lokalnej firmy
- **Liczba:** 45% konsumentów użyło ChatGPT lub innych narzędzi AI do szukania poleceń lokalnych firm (rok wcześniej 6%). Google 71% (rok wcześniej 83%).
- **Źródło:** BrightLocal, "Local Consumer Review Survey 2026", 11.02.2026.
- **Link:** https://www.brightlocal.com/research/local-consumer-review-survey/
- **Region i próba:** USA, 1002 dorosłych, reprezentatywny panel SurveyMonkey.
- **Pewność:** pewne.
- **Uwagi:** Bardzo duży skok rok do roku; ankieta deklaratywna. BrightLocal sprzedaje narzędzia do lokalnego SEO. Dane z USA, nie z Polski.

### AI-11. 4 na 10 konsumentów ufa poleceniom firm od AI
- **Liczba:** 40% konsumentów ufa platformom AI w poleceniach firm; 42% ufa AI tak samo jak tradycyjnym opiniom.
- **Źródło:** BrightLocal, "Local Consumer Review Survey 2026", 11.02.2026.
- **Link:** https://www.brightlocal.com/research/local-consumer-review-survey/
- **Region i próba:** USA, 1002 dorosłych.
- **Pewność:** pewne.
- **Uwagi:** W internecie krążą inne liczby z tego badania (64%, 88%), których nie ma na stronie wydawcy. Używać tylko 40% i 42%.

### AI-12. Google: do odpowiedzi AI nie ma drogi na skróty, liczy się dobra strona
- **Teza:** funkcje AI w Google opierają się na tych samych systemach rankingu i jakości co zwykłe wyszukiwanie. Google zaleca: unikalne, oryginalne treści (nie przepisane z innych stron), aktualne i poprawne informacje, dostępność strony dla Google (zaindeksowana, z możliwością pokazania fragmentu), dobre doświadczenie strony (działa na każdym urządzeniu, szybko się ładuje), zdjęcia i filmy, aktualny Profil Firmy w Google. Nie są potrzebne pliki llms.txt ani specjalne znaczniki; masowe tworzenie stron pod AI łamie zasady antyspamowe.
- **Źródło:** Google Search Central, "Optimizing your website for generative AI features on Google Search" (przewodnik z 2026 r.), "AI features and your website", oraz wpis Johna Muellera "Top ways to ensure your content performs well in Google's AI experiences on Search", 21.05.2025.
- **Link:** https://developers.google.com/search/docs/fundamentals/ai-optimization-guide oraz https://developers.google.com/search/docs/appearance/ai-features oraz https://developers.google.com/search/blog/2025/05/succeeding-in-ai-search
- **Region i próba:** świat (zasady wyszukiwarki).
- **Pewność:** pewne.
- **Uwagi:** To najuczciwsza podstawa dla hasła "dobrze zrobioną stronę polecają czaty AI": nie ma badania, które to mierzy wprost, ale Google oficjalnie mówi, że AI w wyszukiwarce wybiera strony tymi samymi zasadami co wyszukiwarka, a Profil Firmy pomaga być widocznym w odpowiedziach AI.

### AI-13. ChatGPT nie pokaże strony, która blokuje jego wyszukiwarkę
- **Teza:** OpenAI używa robota OAI-SearchBot do pokazywania stron w wyszukiwaniu ChatGPT. Strony, które go blokują, nie pojawią się w odpowiedziach wyszukiwania ChatGPT. Można pozwolić na wyszukiwanie, a jednocześnie zablokować trenowanie modeli (GPTBot).
- **Źródło:** OpenAI, "Overview of OpenAI Crawlers" (dokumentacja).
- **Link:** https://developers.openai.com/api/docs/bots
- **Region i próba:** świat.
- **Pewność:** pewne.
- **Uwagi:** Praktyczny punkt do oferty: "sprawdzamy, czy Twoja strona jest otwarta dla wyszukiwarek AI".

### AI-14. Cytaty, źródła i liczby w tekście zwiększają widoczność w odpowiedziach AI
- **Liczba:** w eksperymencie dodanie do tekstu cytowań źródeł, cytatów i statystyk zwiększyło widoczność w odpowiedziach generatywnych wyszukiwarek o 30-40% (miara długości obecności tekstu w odpowiedzi) i o 15-30% (miara subiektywnego wrażenia). Upychanie słów kluczowych dawało mało albo nic. W teście na Perplexity.ai dodanie cytatów dało +22%.
- **Źródło:** Aggarwal, Murahari, Rajpurohit, Kalyan, Narasimhan, Deshpande, "GEO: Generative Engine Optimization", KDD 2024 (arXiv, wersja 3 z 28.06.2024).
- **Link:** https://arxiv.org/abs/2311.09735 (pełny tekst: https://arxiv.org/html/2311.09735v3)
- **Region i próba:** zbiór testowy GEO-bench, 10 tys. zapytań (wyniki na 1 tys. testowych), Perplexity na 200 przykładach.
- **Pewność:** pewne.
- **Uwagi:** Eksperyment naukowy na modelach z 2023-2024 r., nie pomiar ruchu firm. Dobre uzasadnienie dla bloga z konkretnymi liczbami i źródłami.

### AI-15. Polacy rzadziej niż reszta UE używają generatywnej AI (dane 2025)
- **Liczba:** w 2025 r. z narzędzi generatywnej AI w ostatnich 3 miesiącach korzystało 22,68% Polaków wobec 32,66% w UE; do celów prywatnych 19,13% (UE 25,49%), do pracy 8,36% (UE 15,36%).
- **Źródło:** Eurostat, zbiór "Individuals - use of generative AI tools" (isoc_ai_iaiu), 2025.
- **Link:** https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_ai_iaiu?geo=PL&geo=EU27_2020&lang=en
- **Region i próba:** UE, badanie statystyk publicznych (w Polsce prowadzi je GUS), osoby 16-74 lata.
- **Pewność:** pewne.
- **Uwagi:** Wartość dla Polski zgodna z GUS (22,7% w 2025, patrz PL-6). W 2026 r. w Polsce już 39,8%.

---

## 6. Opinie i zaufanie przy wyborze lokalnej firmy (OPI)

Wszystkie fakty OPI-1 do OPI-5: BrightLocal, "Local Consumer Review Survey 2026", 11.02.2026, https://www.brightlocal.com/research/local-consumer-review-survey/ , USA, 1002 dorosłych (panel SurveyMonkey; wiek 18-29: 22%, 30-44: 25%, 45-59: 28%, 60+: 25%). Firma sprzedaje narzędzia do lokalnego SEO. Dane z USA.

### OPI-1. 97% konsumentów czyta opinie o lokalnych firmach
- **Liczba:** 97% czyta opinie o lokalnych firmach; 41% robi to zawsze (rok wcześniej 29%). 49% ufa opiniom w internecie mniej więcej tak jak poleceniom znajomych.
- **Pewność:** pewne.

### OPI-2. Dwie trzecie wybierze tylko firmę z oceną 4 gwiazdki lub wyżej
- **Liczba:** 68% skorzysta z firmy z oceną 4+ (rok wcześniej 55%); 31% tylko z oceną 4,5+ (rok wcześniej 17%); 10% tylko z oceną 5.
- **Pewność:** pewne.

### OPI-3. Odpowiadanie na opinie się opłaca
- **Liczba:** 89% oczekuje, że właściciel odpowiada na opinie; 80% chętniej wybierze firmę, która odpowiada na wszystkie opinie; 42% raczej nie wybierze firmy, która nigdy nie odpowiada.
- **Pewność:** pewne.
- **Uwagi:** Dobry argument dla panelu, który przypomina o odpowiedziach na opinie.

### OPI-4. Liczą się świeże opinie
- **Liczba:** 74% szuka opinii z ostatnich 3 miesięcy; 32% z ostatnich 2 tygodni; 18% bierze pod uwagę tylko opinie z ostatniego tygodnia.
- **Pewność:** pewne.

### OPI-5. Po dobrych opiniach ponad połowa wchodzi na stronę firmy
- **Liczba:** 54% konsumentów odwiedza stronę firmy po przeczytaniu pozytywnych opinii (w 2019 r. 32%).
- **Pewność:** pewne.
- **Uwagi:** Łączy opinie ze stroną: opinie przyprowadzają ludzi na stronę, a strona musi ich przekonać.

### OPI-6. W USA tylko część małych firm ma własną stronę i wizytówkę Google
- **Liczba:** tylko 35% małych i średnich firm ma Profil Firmy w Google; tylko 40% (wśród firm inwestujących w SEO) deklaruje, że ma osobną stronę internetową firmy.
- **Źródło:** BrightLocal, "SMB Marketing 2025", 7.08.2025.
- **Link:** https://www.brightlocal.com/research/smb-marketing-2025/
- **Region i próba:** USA, 778 właścicieli lub menedżerów małych i średnich firm, ankieta online.
- **Pewność:** pewne (z uwagami).
- **Uwagi:** Sformułowanie raportu jest niejasne (do jakiej grupy odnosi się 40%), a niektóre liczby w raporcie są niespójne. Nie na boks. Dla Polski używać PL-1 i PL-2.

---

## 7. Formularze, kontakt, WhatsApp, czat (KON)

### KON-1. Poprawione formularze wypełnia się szybciej i z mniejszą liczbą błędów
- **Teza:** po zastosowaniu 20 zasad projektowania formularzy ludzie wypełniali je szybciej, rzadziej musieli wysyłać je ponownie i byli bardziej zadowoleni; efekt największy przy słabych formularzach, ale poprawa była też przy dobrych.
- **Źródło:** Google Research Blog, Javier Bargas-Avila i Mirjam Seckler, "Simple is better - Making your web forms easy to use pays off", 14.07.2014; publikacja Seckler i in., CHI 2014.
- **Link:** https://research.google/blog/simple-is-better-making-your-web-forms-easy-to-use-pays-off/
- **Region i próba:** Szwajcaria (Uniwersytet w Bazylei) i Google; 65 osób w laboratorium, 3 prawdziwe formularze z popularnych stron.
- **Pewność:** pewne, starsze.
- **Uwagi:** Konkretne liczby (78% vs 42% bezbłędnych wysyłek za pierwszym razem, "prawie 2 razy częściej wysłany formularz") podaje Nielsen Norman Group (KON-2); w oryginale ich nie odczytano, więc liczby: do sprawdzenia.

### KON-2. 10 zasad dobrego formularza
- **Teza:** formularz ma być krótki (każde usunięte pole pomaga), w jednej kolumnie, z etykietami nad polami, bez tekstu zastępczego zamiast etykiet, z oznaczonymi polami opcjonalnymi (najwyżej 1-2), z wymaganiami podanymi z góry i z wyraźnymi, konkretnymi komunikatami błędów.
- **Źródło:** Nielsen Norman Group, Kathryn Whitenton, "Website Forms Usability: Top 10 Recommendations", 1.05.2016.
- **Link:** https://www.nngroup.com/articles/web-form-design/
- **Region i próba:** wytyczne ekspertów na podstawie badań użyteczności.
- **Pewność:** pewne, starsze (2016; zasady nadal aktualne).

### KON-3. 73% konsumentów woli pisać do firm na komunikatorze
- **Liczba:** 73,3% konsumentów woli komunikator (np. WhatsApp) w kontakcie z firmą.
- **Źródło:** WhatsApp Business (Meta), "State of Business Messaging" 2026; badanie Kantar na zlecenie Meta.
- **Link:** https://whatsappbusiness.com/resources/resource-library/state-of-business-messaging/
- **Region i próba:** 22 rynki (bez Polski; z Europy: Francja, Niemcy, Wielka Brytania, Hiszpania), 11 056 osób w wieku 18-64, IV-IX 2025.
- **Pewność:** pewne.
- **Uwagi:** Badanie zlecone przez właściciela WhatsAppa. Bez Polski, więc na stronie ostrożnie: "w 22 krajach badanych przez Kantar dla Meta".

### KON-4. Prosty język konwertuje lepiej
- **Liczba:** strony docelowe pisane prostym językiem (poziom 5-7 klasy szkoły w USA) konwertują średnio 11,1%, a pisane językiem specjalistycznym 5,3%. Liczba słów i czas czytania są ujemnie skorelowane z konwersją (-18,6% i -19,4%).
- **Źródło:** Unbounce, "2024 Conversion Benchmark Report".
- **Link:** https://unbounce.com/conversion-benchmark-report/
- **Region i próba:** 41 tys. stron, 464 mln odwiedzających, 57 mln konwersji.
- **Pewność:** pewne.
- **Uwagi:** Korelacja, dane z angielskich stron klientów Unbounce. Wyjątek: usługi finansowe.

### KON-5. Niezapowiedziany "bot sprzedawca" sprzedawał jak dobry handlowiec, ale ujawnienie bota obniżało zakupy
- **Liczba:** w eksperymencie z telefonami sprzedażowymi bot AI, o którym klienci nie wiedzieli, sprzedawał tak samo skutecznie jak doświadczeni pracownicy i 4 razy skuteczniej niż niedoświadczeni. Gdy klient wiedział od początku, że rozmawia z botem, zakupy spadały o ponad 79,7%.
- **Źródło:** Luo, Tong, Fang, Qu, "Frontiers: Machines vs. Humans: The Impact of Artificial Intelligence Chatbot Disclosure on Customer Purchases", Marketing Science 38(6), s. 937-947, 2019.
- **Link:** https://ideas.repec.org/a/inm/ormksc/v38y2019i6p937-947.html
- **Region i próba:** eksperyment terenowy, ponad 6200 klientów, wychodzące rozmowy sprzedażowe.
- **Pewność:** pewne.
- **Uwagi:** Dotyczy telefonów wychodzących, nie czatu na stronie. Nie na boks. Przy czacie AI na stronie trzeba informować, że to AI (przepisy UE o AI, do potwierdzenia z prawnikiem), więc ten wynik raczej przestroga, żeby czat był naprawdę pomocny, a nie argument "bot sprzeda za Ciebie".

---

## 8. Blog i treści (BLG)

### BLG-1. Blog działa coraz trudniej: tylko 14% marketerów widzi mocne efekty
- **Liczba:** 13,9% autorów blogów firmowych deklaruje "mocne efekty" (najniżej w historii badania, o 6 pkt poniżej poprzedniego minimum); 18% nie wie, czy blog działa. Publikowanie własnych badań zwiększa szansę na mocne efekty o ok. 50%. Średni wpis ma 1312 słów.
- **Źródło:** Orbit Media, Andy Crestodina, "Blogging Statistics 2026: What 1,042 Content Marketers Told Us About What Works", 8.09.2026.
- **Link:** https://www.orbitmedia.com/blog/blogger-trends/
- **Region i próba:** 1042 marketerów treści (głównie USA), deklaracje, 13. edycja corocznej ankiety.
- **Pewność:** pewne.
- **Uwagi:** Uczciwy wniosek: blog sam z siebie nie daje klientów; pomaga, gdy ma własne dane, konkret i odpowiada na pytania klientów (patrz AI-12, AI-14). Nie obiecywać "blog = więcej leadów" bez warunków.

### BLG-2. Więcej zaindeksowanych stron idzie w parze z większą liczbą zapytań
- **Teza:** firmy z większą liczbą zaindeksowanych stron mają zwykle więcej leadów; dodanie 50-100 stron daje dwucyfrowy wzrost leadów do poziomu kilkuset stron. Blog to sposób na szybkie zwiększenie liczby stron.
- **Źródło:** HubSpot, "Study Shows More Pages Indexed by Google Means More Leads", ok. 2010 (Sophie L. Schmitt; strona zaktualizowana 16.06.2025).
- **Link:** https://blog.hubspot.com/blog/tabid/6307/bid/5806/study-shows-more-pages-indexed-by-google-means-more-leads.aspx
- **Region i próba:** ponad 1400 firm, klienci HubSpot (głównie USA).
- **Pewność:** pewne, starsze.
- **Uwagi:** Korelacja, mediany, klienci samego HubSpot, dane sprzed epoki AI. Dziś Google wprost karze masowe tworzenie stron dla rankingu (AI-12). Raczej nie używać na stronie; do bloga tylko z komentarzem.

### BLG-3. Treść ma być oryginalna, nie przepisana
- **Teza:** Google zaleca treści oparte na własnej wiedzy i unikalnym punkcie widzenia; ogólne streszczenia cudzych materiałów mało wnoszą; masowo produkowane strony łamią zasady.
- **Źródło i link:** jak AI-12 (https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- **Pewność:** pewne.

---

## 9. Polska: strony firm, internet, AI (PL)

### PL-1. Tylko 63% małych firm w Polsce ma stronę, wobec 77% w UE
- **Liczba:** 2025, odsetek przedsiębiorstw ze stroną internetową:
  - 10-49 pracowników: Polska 63,06%, UE 76,67%
  - 50-249: Polska 84,88%, UE 89,68%
  - 250+: Polska 93,61%, UE 95,65%
  - wszystkie 10+: Polska 67,11%, UE 79,02% (w Polsce mniej niż w 2021 r.: 71,41%)
- **Źródło:** Eurostat, "Websites and functionalities by size class of enterprise" (isoc_ciweb), dane 2025.
- **Link:** https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_ciweb?geo=PL&geo=EU27_2020&unit=PC_ENT&indic_is=E_WEB&lang=en
- **Region i próba:** UE; badanie statystyk publicznych (w Polsce GUS); firmy z co najmniej 10 pracującymi, bez rolnictwa, górnictwa i sektora finansowego.
- **Pewność:** pewne.
- **Uwagi:** Badanie nie obejmuje mikrofirm (poniżej 10 osób), a większość biur nieruchomości to mikrofirmy. Dla nich odsetek ze stroną jest najpewniej jeszcze niższy, ale tego nie zmierzono, więc nie pisać takiej liczby.

### PL-2. GUS 2026: 70,7% firm ma stronę, 17,8% używa AI
- **Liczba:** 2026: 70,7% przedsiębiorstw ma własną stronę internetową; 17,8% korzysta z AI (rok wcześniej 8,7%); 48,6% używa mediów społecznościowych; 58,6% kupuje usługi chmurowe.
- **Źródło:** GUS, komunikat "AI, zakupy i sprawy urzędowe. Tak Polacy korzystają z internetu w 2026 roku", 29.10.2026, na podstawie publikacji "Społeczeństwo informacyjne w Polsce w 2026 r." z 21.10.2026.
- **Link:** https://stat.gov.pl/dla-mediow/informacje-prasowe/ai-zakupy-i-sprawy-urzedowe-tak-polacy-korzystaja-z-internetu-w-2026-roku,57,1.html oraz https://stat.gov.pl/obszary-tematyczne/nauka-i-technika-spoleczenstwo-informacyjne/spoleczenstwo-informacyjne/spoleczenstwo-informacyjne-w-polsce-w-2026-r-,2,16.html
- **Region i próba:** Polska; badanie przedsiębiorstw GUS (wg metodologii UE firmy z 10+ pracującymi; komunikat tego nie powtarza).
- **Pewność:** pewne.
- **Uwagi:** Podział na wielkość firm dla 2026 r. jest w tablicach XLSX GUS (nie otwarto). Dla małych firm użyć PL-1 (2025).

### PL-3. Dwie trzecie Polaków szuka w internecie informacji o towarach i usługach
- **Liczba:** 2025: 66,21% osób w wieku 16-74 w Polsce szukało w internecie informacji o towarach i usługach (UE 71,81%).
- **Źródło:** Eurostat, "Individuals - internet activities" (isoc_ci_ac_i), wskaźnik "finding information about goods and services".
- **Link:** https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_ci_ac_i?geo=PL&geo=EU27_2020&indic_is=I_IUIF&unit=PC_IND&ind_type=IND_TOTAL&lang=en
- **Region i próba:** Polska i UE, osoby 16-74, ostatnie 3 miesiące, badanie statystyk publicznych.
- **Pewność:** pewne.
- **Uwagi:** GUS w komunikacie z 5.12.2025 podaje zaokrąglone 66% (MOB-3).

### PL-4. Smartfon to główne okno Polaków do internetu
- Patrz MOB-3 (87,3% łączy się przez smartfon, GUS 2025).

### PL-5. Polacy szybko przekonują się do AI: 39,8% w 2026 r.
- **Liczba:** 2026: 39,8% osób w wieku 16-74 korzystało z narzędzi AI w ostatnich 3 miesiącach (2025: 22,7%, wzrost o 17,1 pkt proc.). Wiek 16-24: 72,5%; 25-34: 62,1%; 55-64: 20,8% (z 7,5%); 65-74: 9,0% (z 2,6%). Zakupy w internecie: 72,9%.
- **Źródło:** GUS, komunikat z 29.10.2026 i "Społeczeństwo informacyjne w Polsce w 2026 r." z 21.10.2026.
- **Link:** https://stat.gov.pl/dla-mediow/informacje-prasowe/ai-zakupy-i-sprawy-urzedowe-tak-polacy-korzystaja-z-internetu-w-2026-roku,57,1.html
- **Region i próba:** Polska, osoby 16-74 lata, badanie GUS.
- **Pewność:** pewne.
- **Uwagi:** Najlepsza polska liczba o AI. Dotyczy korzystania z AI w ogóle, nie konkretnie szukania firm.

### PL-6. Młodzi Polacy rzadziej niż młodzi w UE używali AI (2025)
- **Liczba:** 2025: z generatywnej AI korzystało 63,8% osób w wieku 16-24 w UE i 49,3% w Polsce (jeden z trzech najniższych wyników, obok Rumunii i Włoch); w całej populacji 16-74 w UE 32,7%.
- **Źródło:** Eurostat, news "64% of 16-24-year-olds used AI in 2025", 10.02.2026.
- **Link:** https://ec.europa.eu/eurostat/web/products-eurostat-news/w/edn-20260210-1
- **Region i próba:** UE, badanie statystyk publicznych.
- **Pewność:** pewne.
- **Uwagi:** Rok później (GUS 2026) w Polsce w tej grupie już 72,5%, więc dane 2025 szybko się starzeją.

### PL-7. 61% Polaków używało AI przy decyzjach zakupowych
- **Liczba:** 61% dorosłych Polaków użyło narzędzi AI w ostatnich 6 miesiącach przy planowaniu lub podejmowaniu decyzji zakupowych; 50,8% do porównywania produktów i usług; 48% do sprawdzania opinii.
- **Źródło:** raport On Board Think Kong (OBTK), badanie SW Research, CAWI, kwiecień 2026; opis w ITwiz z 26.05.2026.
- **Link:** https://itwiz.pl/juz-61-polakow-korzysta-z-chatbotow-ai-podczas-zakupow/
- **Region i próba:** Polska, 830 dorosłych, panel SW Panel, próba reprezentatywna wg płci, wieku, wykształcenia, dochodu i miejscowości.
- **Pewność:** do sprawdzenia.
- **Uwagi:** Nie znaleziono pełnego raportu OBTK. Wynik dużo wyższy niż GUS (PL-5), bo inne pytanie i panel internetowy. Nie używać na stronie bez raportu.

---

## 10. Rynek nieruchomości (NIE)

### NIE-1. Prawie połowa zapytań o nieruchomość przez stronę biura zostaje bez odpowiedzi
- **Liczba:** 47% zapytań wysłanych przez strony biur nieruchomości nie dostało żadnej odpowiedzi; średni czas odpowiedzi 8 h 17 min, mediana 39 min. Na dniach otwartych 42% prowadzących nie poprosiło o kontakt, a 62% odwiedzających nie dostało żadnego kontaktu potem.
- **Źródło:** Mike DelPrete (niezależny analityk rynku nieruchomości), "Secret Shopping: 47% of Online Property Inquiries Are Ignored", 13.08.2024.
- **Link:** https://www.mikedp.com/articles/2024/8/13/secret-shopping-47-of-online-property-inquiries-are-ignored
- **Region i próba:** USA; ponad 100 testów "tajemniczego klienta" w ponad 25 biurach (każde 2-3 razy), zapytania o mieszkania w medianie cen, wysyłane w dni robocze w godzinach pracy przez formularze na stronach biur.
- **Pewność:** pewne.
- **Uwagi:** Mała próba, USA. Ale bardzo trafne dla oferty CRM: szybka odpowiedź to łatwa przewaga nad konkurencją.

### NIE-2. Dwie trzecie zapytań przez strony biur bez odpowiedzi w ciągu doby (2026)
- **Liczba:** 68% zapytań internetowych bez odpowiedzi w ciągu 24 h; tylko 18% rozmawiało z agentem w ciągu doby, 10% w ciągu godziny; prawie 1 na 10 formularzy nie działał poprawnie. Telefony: prawie trzy czwarte bez kontaktu zwrotnego w ciągu doby.
- **Źródło:** Pied Piper Management, "2026 Real Estate Lead Handling Effectiveness Study"; opis Florida Realtors, 13.10.2026.
- **Link:** https://www.floridarealtors.org/news-media/news-articles/2026/10/real-estate-inquiries-often-fail-reach-agents
- **Region i próba:** USA, 2198 zapytań telefonicznych i internetowych do biur 21 dużych sieci.
- **Pewność:** do sprawdzenia.
- **Uwagi:** Nie znaleziono komunikatu samego Pied Piper. Po potwierdzeniu u źródła to byłby bardzo dobry boks.

### NIE-3. Większość kupujących zatrudnia pierwszego agenta, z którym się skontaktuje
- **Liczba:** wg relacji z raportów Zillow: 47% (2025) i 54% (2026) kupujących zatrudniło pierwszego agenta, z którym się skontaktowało.
- **Źródło:** Zillow Consumer Housing Trends Report 2025/2026.
- **Link:** https://www.zillow.com/research/buyers-housing-trends-report-2025-35688 (strona blokuje automat, 403)
- **Pewność:** do sprawdzenia.
- **Uwagi:** Bardzo trafne ("kto pierwszy odpowie, ten wygrywa"), ale liczby widać tylko w relacjach innych serwisów.

### NIE-4. W USA prawie wszyscy kupujący i sprzedający korzystają z agenta
- **Liczba:** 88% kupujących i 91% sprzedających korzystało z agenta lub pośrednika (transakcje 07.2024-06.2025); w edycji 2026 92% sprzedających. Agenci byli najbardziej zaufanym źródłem informacji, przed ogłoszeniami w internecie.
- **Źródło:** National Association of REALTORS, "2025 Profile of Home Buyers and Sellers" (omówienie Jessica Lautz, 3.11.2025; artykuł NAR z 4.11.2025) oraz strona "Highlights" edycji 2026.
- **Link:** https://www.nar.realtor/blogs/economists-outlook/top-10-takeaways-from-nars-2025-profile-of-home-buyers-and-sellers oraz https://www.nar.realtor/magazine/real-estate-news/nar-2025-profile-of-home-buyers-sellers-reveals-market-extremes oraz https://www.nar.realtor/research-and-statistics/research-reports/highlights-from-the-profile-of-home-buyers-and-sellers
- **Region i próba:** USA, ankieta wśród osób, które niedawno kupiły lub sprzedały dom (wielkość próby nie podana na tych stronach).
- **Pewność:** pewne.
- **Uwagi:** Rynek USA działa inaczej niż polski (tam agent jest standardem). Do bloga, nie na boks.

### NIE-5. Czego Polacy oczekują od ogłoszenia i agenta (Otodom 2022)
- **Liczba:** 63% docenia wirtualny spacer 3D; 55% ponad 10 dobrych zdjęć; blisko 50% korzystało z serwisów ogłoszeniowych przy ostatnim zakupie lub najmie. 40% Polaków ma pozytywną opinię o agentach (24% w 2017 r.); 61% osób, które współpracowały z agentem, ocenia współpracę dobrze.
- **Źródło:** Otodom, badanie "Wizerunek pośrednika nieruchomości" wykonane przez IQS, październik 2022; komunikat z 7.11.2022.
- **Link:** https://media.otodom.pl/polacy-coraz-bardziej-wymagajacy-w-stosunku-do-agentow-nieruchomosci
- **Region i próba:** Polska; wielkość próby i metoda nie podane w komunikacie.
- **Pewność:** pewne (zgodne z komunikatem), ale bez opisu próby.
- **Uwagi:** Nie na boks z liczbą (brak próby). Do bloga z dopiskiem "badanie IQS dla Otodom, 2022". Nie znaleziono nowszych edycji z próbą.

### NIE-6. Klienci biur chcą czasu do namysłu i bezpieczeństwa transakcji (Otodom 2021)
- **Liczba:** wśród osób z doświadczeniem współpracy z pośrednikiem: 91% chce mieć czas na decyzję bez presji; 90% oczekuje sprawdzenia stanu prawnego; 90% pomocy w znalezieniu nieruchomości i bezpieczeństwa transakcji; 89% szerokiego wyboru ofert i pomocy w negocjacjach. 56% korzystających ocenia pośredników dobrze.
- **Źródło:** Otodom, badanie "Wizerunek pośrednika nieruchomości", IQS, komunikat z 27.10.2021.
- **Link:** https://media.otodom.pl/polacy-doceniaja-agentow-nieruchomosci
- **Region i próba:** Polska; wielkość próby nie podana.
- **Pewność:** pewne (zgodne z komunikatem), ale bez opisu próby.
- **Uwagi:** Przydatne do treści strony biura (co podkreślać), nie na boks z liczbą.

### NIE-7. Firmy z branży nieruchomości (10+ osób) częściej niż średnia mają stronę
- **Liczba:** 2025: 81,14% polskich firm z działu "obsługa rynku nieruchomości" (NACE L68) z 10+ pracującymi ma stronę (UE 84,12%).
- **Źródło:** Eurostat, "Websites and functionalities by NACE Rev. 2 activity" (isoc_ciwebn2).
- **Link:** https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_ciwebn2?geo=PL&geo=EU27_2020&unit=PC_ENT&indic_is=E_WEB&lang=en
- **Region i próba:** Polska i UE; tylko firmy 10+.
- **Pewność:** do sprawdzenia.
- **Uwagi:** Zbiór ma oznaczenie "niska wiarygodność", a wartości odczytano z surowych danych bez etykiet. Przede wszystkim: nie obejmuje mikrofirm, czyli większości biur nieruchomości. Nie używać na stronie.

---

## 11. Propozycje boksów na stronę sprzedażową (tylko fakty pewne)

Każdy boks: liczba lub nagłówek, jedno zdanie, krótkie źródło, identyfikator. Przy boksach z danymi starszymi rok jest w źródle celowo.

1. **53%**
   Tyle wizyt na telefonie może przepaść, gdy strona ładuje się dłużej niż 3 sekundy.
   Źródło: Google, 2016 | SZY-1
   (Dane starsze: zawsze z rokiem; wersja z zastrzeżeniem w dopisku "dane Google z 2016 r.")

2. **+21,6%**
   O tyle więcej osób kończyło wysyłanie formularza, gdy strona na telefonie przyspieszyła o 0,1 sekundy.
   Źródło: Deloitte dla Google, 2020 | SZY-2

3. **Nawet 3x więcej zapytań**
   Strony firm usługowych ładujące się w 1 sekundę miały około trzy razy wyższą konwersję niż ładujące się 5 sekund.
   Źródło: Portent, 2022 | SZY-3

4. **Ponad połowa stron jest za wolna**
   Tylko 48% stron na telefonach spełnia normy szybkości Google, więc szybka strona wciąż wyróżnia Cię na tle konkurencji.
   Źródło: HTTP Archive, Web Almanac 2025 | SZY-6

5. **0,05 sekundy**
   Tyle wystarczy, żeby klient ocenił wygląd Twojej strony, zanim przeczyta choć jedno słowo.
   Źródło: Google Research, 2012 | WRA-1

6. **87%**
   Polaków korzysta z internetu przez smartfon, więc Twoja strona musi działać przede wszystkim na telefonie.
   Źródło: GUS, 2025 | MOB-3

7. **47% zapytań bez odpowiedzi**
   Prawie połowa zapytań wysłanych przez strony biur nieruchomości w USA nie dostała żadnej odpowiedzi, a szybki kontakt to łatwa przewaga.
   Źródło: Mike DelPrete, 2024 | NIE-1

8. **45%**
   Tyle konsumentów w USA pytało już ChatGPT lub inną AI o polecenie lokalnej firmy (rok wcześniej 6%).
   Źródło: BrightLocal, 2026 | AI-10

9. **39,8% Polaków używa AI**
   W 2026 r. prawie 4 na 10 Polaków korzystało z narzędzi AI, rok wcześniej niecałe 23%.
   Źródło: GUS, 2026 | PL-5

10. **AI wybiera strony jak Google**
    Google potwierdza, że jego odpowiedzi AI opierają się na tych samych zasadach co wyszukiwarka: liczy się oryginalna treść, szybkość i aktualne dane firmy.
    Źródło: Google Search Central, 2026 | AI-12

11. **54%**
    Ponad połowa klientów po przeczytaniu dobrych opinii wchodzi na stronę firmy, więc strona musi dokończyć to, co zaczęły opinie.
    Źródło: BrightLocal, 2026 | OPI-5

12. **63% vs 77%**
    Tylko 63% małych firm w Polsce ma stronę internetową, w UE 77%, więc dobra strona nadal Cię wyróżnia.
    Źródło: Eurostat, 2025 | PL-1

Zapasowe (też pewne): "8% zamiast 15%" (przy podsumowaniu AI ludzie klikają w wyniki prawie o połowę rzadziej, Pew Research, 2025, AI-5); "+120%" (marki cytowane w podsumowaniach AI Google mają ponad 2 razy więcej kliknięć niż niecytowane, Seer Interactive, 2026, AI-7, z dopiskiem, że to korelacja); "80%" (chętniej wybiera firmę, która odpowiada na wszystkie opinie, BrightLocal, 2026, OPI-3).

Uwaga do boksu 3: w Portent to strony B2B; sformułowanie "firm usługowych" jest uproszczeniem, bezpieczniej napisać "strony firm B2B". Uwaga do boksów 7, 8, 11: dane z USA, warto to zaznaczyć drobnym dopiskiem "USA".

---

## 12. Propozycje wpisów na blog

1. **"3 sekundy, które kosztują Cię klientów"**
   O czym: jak czas ładowania wpływa na porzucenia i wysłane formularze; co w praktyce spowalnia stronę.
   Dla kogo: właściciel małej firmy, który ma starą stronę.
   Fakty: SZY-1, SZY-2, SZY-3, SZY-6, SZY-8.

2. **"Core Web Vitals po ludzku: czy Twoja strona przechodzi test Google?"**
   O czym: czym są wskaźniki Google, jak je sprawdzić, ile naprawdę ważą w rankingu (uczciwie: treść ważniejsza).
   Dla kogo: właściciel firmy, który słyszał o SEO.
   Fakty: SZY-4, SZY-5, SZY-6, SZY-7, MOB-4.

3. **"50 milisekund: co klient widzi, zanim przeczyta pierwsze słowo"**
   O czym: pierwsze wrażenie, prostota i "typowość" wyglądu, 10 zasad wiarygodności Stanforda.
   Dla kogo: biura nieruchomości i usługi lokalne planujące nową stronę.
   Fakty: WRA-1, WRA-2, WRA-3.

4. **"Telefon w ręku klienta: jak Polacy korzystają z internetu w 2026 r."**
   O czym: smartfon jako główne urządzenie, różnica między "ludźmi" a "ruchem", indeksowanie mobilne.
   Dla kogo: każda mała firma.
   Fakty: MOB-1, MOB-2, MOB-3, MOB-4, PL-3.

5. **"Odpowiedz, zanim zrobi to konkurencja"**
   O czym: czas reakcji na zapytanie, co pokazują testy "tajemniczego klienta", jak to zautomatyzować w CRM.
   Dla kogo: biura nieruchomości, firmy usługowe.
   Fakty: NIE-1, ODP-2; po sprawdzeniu oryginałów ODP-1, NIE-2, NIE-3.

6. **"Tajemniczy klient w biurze nieruchomości: czego uczą testy z USA"**
   O czym: wyniki DelPrete (formularze, dni otwarte), lista kontrolna obsługi zapytań.
   Dla kogo: właściciele biur nieruchomości.
   Fakty: NIE-1, NIE-4, NIE-6.

7. **"ChatGPT poleca firmy. Jak trafić do jego odpowiedzi?"**
   O czym: ilu ludzi pyta AI o firmy, co oficjalnie mówią Google i OpenAI, czego nie robić (llms.txt, upychanie słów).
   Dla kogo: właściciele firm zainteresowani "pozycjonowaniem w AI".
   Fakty: AI-10, AI-11, AI-12, AI-13, AI-14, MOB-6.

8. **"Podsumowania AI w Google: mniej kliknięć, ale do kogo trafiają?"**
   O czym: spadek kliknięć, kto jest cytowany, dlaczego nie trzeba być na 1. miejscu.
   Dla kogo: firmy, którym spada ruch z Google.
   Fakty: AI-5, AI-6, AI-7, AI-8, AI-9.

9. **"Ilu Polaków korzysta z AI i co to znaczy dla małej firmy"**
   O czym: dane GUS i Eurostatu, różnice wiekowe, tempo zmian.
   Dla kogo: właściciele firm w Polsce.
   Fakty: PL-5, PL-6, AI-15, PL-2; PL-7 tylko po sprawdzeniu raportu.

10. **"Opinie w Google: ile gwiazdek potrzebujesz i dlaczego warto odpowiadać"**
    O czym: próg 4 i 4,5 gwiazdki, świeżość opinii, odpowiedzi właściciela, droga od opinii do strony.
    Dla kogo: usługi lokalne, biura nieruchomości.
    Fakty: OPI-1, OPI-2, OPI-3, OPI-4, OPI-5.

11. **"Formularz, który ludzie wypełniają: 10 zasad"**
    O czym: krótkie formularze, etykiety, błędy, prosty język, łatwy kontakt.
    Dla kogo: każdy, kto zbiera zapytania przez stronę.
    Fakty: KON-1, KON-2, KON-4, WRA-3.

12. **"WhatsApp, czat czy telefon? Jak klienci chcą pisać do firm"**
    O czym: preferencje komunikatorów, kiedy czat AI pomaga, a kiedy szkodzi, obowiązek informowania o AI.
    Dla kogo: małe firmy rozważające czat na stronie.
    Fakty: KON-3, KON-5, MOB-6.

13. **"Blog firmowy w 2026 r.: czy to jeszcze działa?"**
    O czym: uczciwie o spadku skuteczności blogów, co działa (własne dane, konkret, odpowiedzi na pytania klientów).
    Dla kogo: właściciele, którzy zastanawiają się, czy pisać bloga.
    Fakty: BLG-1, BLG-2, BLG-3, AI-14.

14. **"Mała firma bez strony? Co mówią dane GUS i Eurostatu"**
    O czym: ile firm w Polsce ma stronę, porównanie z UE, czego statystyka nie pokazuje (mikrofirmy).
    Dla kogo: mikro i małe firmy bez strony lub z wizytówką na Facebooku.
    Fakty: PL-1, PL-2, OPI-6.

15. **"Wirtualny spacer i 10 zdjęć: czego klienci oczekują od biura nieruchomości"**
    O czym: oczekiwania klientów wobec ogłoszeń i agentów w Polsce, jak to pokazać na stronie biura.
    Dla kogo: biura nieruchomości.
    Fakty: NIE-5, NIE-6, OPI-5 (zaznaczyć, że badania Otodom nie podają próby).

---

## 13. Ostrzeżenia: popularne liczby, których nie używać (albo tylko po poprawieniu)

1. **"53% użytkowników opuszcza stronę po 3 sekundach (Google, 2018)"**
   Oryginał (Google, 2016, SZY-1) mówi o wizytach, które są prawdopodobnie porzucane, a nie o użytkownikach, i pochodzi z 2016 r. (dane z marca 2016, era 3G). Rok 2018 to data późniejszych powtórzeń. Używać tylko w wersji poprawnej.

2. **"Wydłużenie ładowania z 1 do 3 s zwiększa odrzucenia o 32% (do 5 s o 90%, do 10 s o 123%)"**
   Przypisywane Google/SOASTA 2017. Strona Think with Google, która to podawała, już nie istnieje (przekierowanie), PDF nieczytelny. Dziś nie da się tego sprawdzić u źródła (SZY-9).

3. **"Amazon traci 1% sprzedaży na każde 100 ms opóźnienia"**
   Nie znaleziono źródła pierwotnego; krąży w zestawieniach bez odnośnika. Nie używać.

4. **"1 sekunda opóźnienia = 7% mniej konwersji"**
   Pochodzi z raportu Aberdeen Group z 2008 r. (zapowiedź prasowa z 10.12.2008, strona niedostępna dla automatu); bywa mylone z liczbą Akamai 2017 ("100 ms = do 7%") i przypisywane Google. Dane bardzo stare. Nie używać.

5. **"100 ms opóźnienia obniża konwersję o 7% (Akamai)"**
   W oryginale "nawet o 7%" (wartość maksymalna), głównie telefony w sklepach internetowych, 2017. Komunikatu nie dało się odczytać (SZY-10). Nie używać bez sprawdzenia.

6. **"Portent: każda sekunda ładowania obniża konwersję o 4,42%"**
   Ta liczba pochodzi z wcześniejszej wersji artykułu Portent (2019). Wersja z 2022 r. jej nie zawiera, a sama ma niespójności. Używać tylko SZY-3 (2022).

7. **"75% ludzi ocenia wiarygodność firmy po wyglądzie strony (Stanford)"**
   Nie znaleziono tej liczby w materiałach Stanforda. Badanie Stanforda z 2002 r. podawało ok. 46% komentarzy o wyglądzie (WRA-4, też do sprawdzenia), a strona z wytycznymi (WRA-3) nie podaje żadnych procentów. Nie używać.

8. **"94% pierwszych wrażeń dotyczy designu"**
   Pochodzi z badania Sillence i in. (CHI 2004) o zaufaniu do stron o zdrowiu, ok. 15 uczestników z nadciśnieniem; dotyczyło powodów odrzucania stron, nie "pierwszych wrażeń". Różne blogi podają różne liczby (83%, 94%). Oryginału nie otwarto. Nie używać.

9. **"46% wyszukiwań w Google ma charakter lokalny"**
   To wypowiedź przedstawiciela Google na konferencji w 2018 r., przekazana na Twitterze; brak opublikowanego badania i definicji (Search Engine Roundtable, 17.10.2018: https://www.seroundtable.com/google-46-of-searches-have-local-intent-26529.html). Nie używać.

10. **"76% osób szukających czegoś w pobliżu odwiedza firmę w ciągu doby"**
    Google 2016, USA; strona źródłowa usunięta; dotyczy sklepów i lokali. Często mylone z liczbą z 2014 r. (50%). Do sprawdzenia (MOB-7), na stronę nie.

11. **"78% klientów kupuje od firmy, która odpowie pierwsza"**
    Przypisywane "Lead Connect", bez opisu badania, próby ani metody. Najstarszy ślad to materiał firmy sprzedającej narzędzia (2008). Nie znaleziono źródła pierwotnego. Nie używać.

12. **"Kontakt w 5 minut daje 21 razy (albo 100 razy) większą szansę (badanie MIT)"**
    Badanie "Lead Response Management" z 2007 r. to dane jednej firmy (InsideSales), nierecenzowane; "MIT" to afiliacja jednego autora. 100x dotyczy szansy na dodzwonienie się, 21x kwalifikacji, nie sprzedaży (ODP-3). Nie używać na stronie.

13. **"Odpowiedź w godzinę daje 7 razy większą szansę na sprzedaż (Harvard)"**
    W HBR (2011) chodzi o kwalifikację leada (rozmowę z decydentem), nie o sprzedaż. Tekst za płatnym dostępem (ODP-1). Po sprawdzeniu oryginału można używać w poprawnej wersji, z rokiem 2011.

14. **"Firmy z blogiem mają 55% więcej odwiedzin, 97% więcej linków i 434% więcej zaindeksowanych stron" oraz "67% więcej leadów" (HubSpot)**
    Dane z lat 2009-2012, klienci HubSpot, korelacja; oryginalnego wpisu z 2009 r. nie znaleziono. Dziś Google karze masowe tworzenie treści. Nie używać.

15. **"Gartner: ruch z wyszukiwarek spadnie o 25% do 2026 r."**
    To prognoza z lutego 2024 r., nie pomiar (komunikat Gartnera zablokowany dla automatu, 403). Nie przedstawiać jako faktu. Do opisu zmian lepsze są pomiary: AI-5, AI-6, AI-9.

16. **"Zero-click wzrósł z 56% do 69% (Similarweb)"**
    Dotyczy wyszukiwań związanych z newsami, nie usług lokalnych; raportu Similarweb nie otwarto (tylko relacje prasowe z lipca 2025). Nie używać.

17. **"AI Overviews obniżają kliknięcia o 34,5% (Ahrefs)"**
    Nieaktualne. Nowsza wersja tego samego badania (4.02.2026) podaje 58% (AI-6). Zawsze z datą i informacją, że to korelacja.

18. **"76% cytowań w AI Overviews pochodzi z top 10 Google"**
    Nieaktualne (lipiec 2025). Aktualizacja Ahrefs z 2.03.2026: ok. 38% (AI-8).

19. **"Kliknięcia z podsumowań AI są lepszej jakości" (Google)**
    Google napisał to we wpisie z 21.05.2025, ale bez żadnych danych i metody. Nie przedstawiać jako wyniku badania.

20. **"BrightLocal: 64% użytkowników AI ufa jej tak jak opiniom" / "88% sprawdza źródła AI"**
    Tych liczb nie ma na stronie raportu BrightLocal 2026; są tam 40% i 42% (AI-11). Nie używać 64% i 88%.

21. **"W Polsce większość ruchu na stronach to telefony"**
    StatCounter dla Polski w listopadzie 2026 pokazuje przewagę komputerów (56,82% wobec 42,52%, MOB-2). Prawdziwe i mocne jest co innego: 87,3% Polaków korzysta z internetu przez smartfon (MOB-3). Nie mieszać tych miar.

22. **"Tylko 40% lokalnych firm ma stronę (BrightLocal)"**
    Dotyczy małych i średnich firm w USA, i to w niejasno opisanej grupie (firmy inwestujące w SEO). Nie przenosić na Polskę; dla Polski są dane Eurostatu i GUS (PL-1, PL-2).

23. **"90% klientów oczekuje odpowiedzi w 10 minut (HubSpot)"**
    W oryginale (ankieta HubSpot 2018, bez opisanej metody): 90% uważa "natychmiastową" odpowiedź za ważną przy pytaniach do obsługi klienta, a 60% rozumie "natychmiast" jako 10 minut lub mniej. To nie to samo co "oczekuje odpowiedzi w 10 minut" (ODP-4).

24. **Liczby o tym, że "czat na stronie zwiększa sprzedaż o X%"**
    Nie znaleziono niezależnych badań o czatach na stronach małych firm; krążące liczby pochodzą zwykle od sprzedawców czatów. Jedyne solidne badanie (KON-5) dotyczy telefonów sprzedażowych i pokazuje też ryzyko spadku sprzedaży po ujawnieniu bota. Nie obiecywać konkretnego wzrostu.
