# Baza wiedzy flyilo.com/aplikacje - research

Stan na 7.12.2026. Materiał dla czatu AI na stronie ("jak możemy pomóc") i dla strony "Problemy, które rozwiązujemy".

Przekaz: nie tyle budujemy aplikacje, co rozwiązujemy problemy firm. Oferta: aplikacje AI, CRM-y, generatory ofert i automatyzacje na zamówienie dla MŚP. Cena 10 / 20 / 30 tys. zł, najpierw robimy, klient płaci, gdy mu pasuje.

## Zasady czytania tego pliku

- Liczby pochodzą z podanych źródeł. Gdzie nie znalazłem źródła, pole jest oznaczone "szacunek" z jednozdaniowym uzasadnieniem. Szacunków nie wolno podawać klientom jako faktów.
- Wiele liczb pochodzi z badań zagranicznych (USA/UE) lub z materiałów firm sprzedających oprogramowanie. Oznaczyłem to przy źródle ("źródło sprzedawcy"). Czat powinien mówić "według badania X", a nie "u Ciebie będzie tak samo".
- Sekcje "Objawy" zawierają typowe sytuacje i zdania w formie parafrazy (oznaczone "parafraza"), nie dosłowne cytaty z forów. Nie cytować ich jako wypowiedzi prawdziwych osób.
- Przykłady firm: tam, gdzie nie znalazłem sprawdzalnego wdrożenia z linkiem, piszę "brak sprawdzonego przykładu". Nie wymyślamy case studies flyilo.
- Warunki oferty flyilo poza podanymi wyżej (cena 10/20/30 tys., najpierw robimy, płatność gdy pasuje) są "do ustalenia w rozmowie".

## Najważniejsze liczby (do szybkiego użycia)

1. Handlowcy poświęcają na sprzedaż tylko 28% tygodnia (Salesforce, State of Sales). [link](https://www.salesforce.com/news/stories/sales-research-2023/)
2. Technologie mogą zautomatyzować czynności zajmujące 60-70% czasu pracowników (McKinsey Global Institute, 2023). [link](https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier)
3. Średnio 70,22% koszyków w e-commerce jest porzucanych (Baymard Institute, średnia 50 badań). [link](https://baymard.com/lists/cart-abandonment-rate)
4. W badaniu 114 firm B2B ponad 99% nie odpowiedziało w 5 minut, a średni czas odpowiedzi mailem to prawie 12 godzin (Workato). [link](https://www.workato.com/the-connector/lead-response-time-study/)
5. 87% polskich przedsiębiorców deklaruje, że klienci płacą im po terminie; 53,3% firm ma należności przeterminowane ponad 30 dni (BIK, lipiec 2026). [link](https://bank.pl/?p=553376)

---

# Problemy

## Problemy ogólne (każda branża)

### G1. Praca o pracy: czas znika na przełączaniu się między narzędziami

- **Objawy:** Zapytania w mailu, w Messengerze, w WhatsAppie i w Excelu. Zadania w trzech miejscach. Parafraza: "Wiem, że ktoś o to pytał, ale nie pamiętam gdzie".
- **Koszt:** Według Asana Anatomy of Work Index (ponad 10 tys. pracowników umysłowych) 60% czasu idzie na "pracę o pracy" (spotkania, statusy, szukanie informacji), a nie na właściwą pracę; średnio 209 godzin rocznie na pracę zdublowaną. Uwaga: to badanie globalne, głównie większych organizacji.
- **Rozwiązanie:** Jedna wewnętrzna aplikacja (lekki CRM / panel zadań) zbierająca zapytania i zadania z maila, formularza i komunikatorów w jednym widoku z przypisanym właścicielem.
- **Oszczędność:** Przykład ClassPass po skonsolidowaniu pracy w jednym narzędziu: 25% mniej spotkań zespołu, 20% wyższa efektywność, kampanie o 30-40% szybciej (dane Asana, źródło sprzedawcy). Szacunek dla MŚP: kilka godzin tygodniowo na osobę, bo skala "przełączania się" jest podobna, ale zespoły są mniejsze.
- **Przykłady:** ClassPass (Asana, link niżej).
- **Źródła:** [Asana - Why work about work is bad](https://asana.com/resources/why-work-about-work-is-bad); [Spider's Web, przegląd badań o rozproszeniu narzędzi (artykuł sponsorowany przez Bitrix24)](https://spidersweb.pl/2026/05/ile-systemow-ma-twoja-firma.html) - tam: średnia organizacja używa 106 aplikacji SaaS (BetterCloud), a Freshworks szacuje około 7 godzin tygodniowo traconych na niespójne narzędzia.

### G2. Szukanie informacji i dokumentów

- **Objawy:** "Gdzie jest ta umowa?", "Kto ostatnio rozmawiał z tym klientem?", wiele wersji tego samego pliku w mailach.
- **Koszt:** McKinsey Global Institute (szacunek z 2012, cytowany w raporcie z 2023): pracownicy umysłowi spędzają około jednej piątej czasu na szukaniu i zbieraniu informacji.
- **Rozwiązanie:** Wewnętrzna wyszukiwarka z AI po dokumentach firmy (umowy, oferty, maile, instrukcje) z odpowiedziami ze wskazaniem źródła.
- **Oszczędność:** Źródło nie podaje oszczędności z wyszukiwarki wewnętrznej. Szacunek: w ramach tej jednej piątej czasu da się odzyskać część, ale rząd wielkości zależy od tego, jak dużo dokumentów firma ma; do zmierzenia w pilotażu.
- **Przykłady:** brak sprawdzonego przykładu w MŚP z liczbami.
- **Źródła:** [McKinsey - economic potential of generative AI](https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier).

### G3. Ręczne przepisywanie danych między systemami

- **Objawy:** Dane klienta wpisywane z maila do Excela, z Excela do faktury, z faktury do systemu księgowego. Parafraza: "Wpisuję to samo trzy razy".
- **Koszt:** Salesforce: handlowcy poświęcają na sprzedaż tylko 28% tygodnia, resztę pochłaniają zarządzanie transakcjami i wpisywanie danych; w wydaniu 2024 Salesforce podaje, że 70% czasu to zadania niesprzedażowe. Dotyczy zespołów sprzedaży, ale mechanizm jest ten sam w MŚP.
- **Rozwiązanie:** Automatyzacja przepływu danych (formularz, mail lub rozmowa trafia od razu do CRM, a z CRM do oferty i faktury); odczyt danych z dokumentów przez AI.
- **Oszczędność:** Salesforce nie podaje liczby godzin zaoszczędzonych dzięki AI w tym raporcie. Badanie Brynjolfsson, Li, Raymond (NBER, 5179 pracowników obsługi klienta): wzrost produktywności o 14% przy asystencie AI, o 34% u mniej doświadczonych. To obsługa klienta, nie wpisywanie danych, więc traktować jako rząd wielkości.
- **Przykłady:** badanie NBER (poniżej).
- **Źródła:** [Salesforce - sales research](https://www.salesforce.com/news/stories/sales-research-2023/); [Salesforce - sales AI statistics 2024](https://salesforce.com/news/stories/sales-ai-statistics-2024); [NBER - Generative AI at Work](https://www.nber.org/papers/w31161).

### G4. Excel jako baza danych firmy

- **Objawy:** Wiele plików z różnymi wersjami, formuły, które ktoś kiedyś "poprawił", brak historii zmian. Parafraza: "Nikt nie wie, który plik jest aktualny".
- **Koszt:** Prof. Raymond Panko (przegląd audytów): w audytach arkuszy z lat 1997 i późniejszych błędy znaleziono w 91% arkuszy (54 arkusze); w nowszych audytach co najmniej 86%. Próby są małe, ale kierunek jest spójny.
- **Rozwiązanie:** Prosta aplikacja z walidacją danych, historią zmian i uprawnieniami, zastępująca arkusz (oferty, zamówienia, stany, rozliczenia).
- **Oszczędność:** Szacunek: trudno wyrazić w godzinach; główny zysk to mniej błędów w ofertach i rozliczeniach. Uzasadnienie: źródło mierzy częstość błędów, nie czas.
- **Przykłady:** brak sprawdzonego przykładu z liczbami.
- **Źródła:** [Panko - What we know about spreadsheet errors (arXiv)](https://arxiv.org/pdf/0802.3457.pdf).

### G5. Zapomniany follow-up (klient poprosił o ofertę i cisza)

- **Objawy:** Wysłana oferta bez przypomnienia, "odezwę się za tydzień" bez notatki. Parafraza: "Połowa ofert umiera, bo nikt nie zadzwonił drugi raz".
- **Koszt:** Brak wiarygodnego źródła z liczbą dla MŚP w Polsce. Szacunek: koszt to utracone oferty, które były już opłacone czasem (wycena, spotkanie); każdy dodatkowy kontakt kosztuje minuty, a oferta pochłonęła godziny.
- **Rozwiązanie:** CRM z automatycznymi zadaniami i przypomnieniami (po 2, 5, 10 dniach), szkicem wiadomości przygotowanym przez AI i alertem, gdy klient otworzył ofertę.
- **Oszczędność:** Salesforce (2024): 83% zespołów sprzedaży korzystających z AI odnotowało wzrost przychodów w roku, wobec 66% bez AI; korelacja, nie dowód przyczyny. Źródło sprzedawcy.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Salesforce - sales AI statistics 2024](https://salesforce.com/news/stories/sales-ai-statistics-2024).

### G6. Wolna odpowiedź na zapytanie klienta

- **Objawy:** Zapytanie przychodzi po godzinach lub gdy właściciel jest u klienta; odpowiedź następnego dnia.
- **Koszt:** Workato zbadało 114 firm B2B: ponad 99% nie odpowiedziało w 5 minut, średnio 11 godzin 54 minuty na odpowiedź mailem, prawie co piąta firma w ogóle nie odpisała. HubSpot (dane z badania): średni pierwszy kontakt około 61 godzin, mediana 3 godziny 8 minut, 47% firm nie odpowiedziało wcale. Badanie cytowane przez Workato (Harvard Business Review, 15 000 leadów): szansa na kwalifikację leada spada o 400% przy wydłużeniu czasu reakcji z 5 do 10 minut. Uwaga: to dane B2B z USA, w Polsce czas może być inny.
- **Rozwiązanie:** Natychmiastowa odpowiedź automatyczna z pytaniami kwalifikującymi, asystent AI na stronie i WhatsAppie, przypisanie leada do osoby z alertem.
- **Oszczędność:** Workato: firmy z narzędziami do kierowania leadów odpowiadały średnio po 3 godzinach 32 minutach wobec prawie 13 godzin bez nich.
- **Przykłady:** badanie Workato (anonimowe firmy).
- **Źródła:** [Workato - lead response time study](https://www.workato.com/the-connector/lead-response-time-study/); [HubSpot - average lead response time](https://blog.hubspot.com/sales/average-lead-response-time-sales-data).

### G7. Nieodebrane telefony

- **Objawy:** Właściciel na budowie, w gabinecie z pacjentem albo w kuchni; telefon dzwoni, klient dzwoni do następnej firmy.
- **Koszt:** CallRail (dane klientów, źródło sprzedawcy): średnio 28% połączeń do firm pozostaje nieodebranych. Liczby o odsetku klientów, którzy dzwonią do konkurencji, nie udało mi się zweryfikować, więc ich nie podaję.
- **Rozwiązanie:** Asystent głosowy lub SMS "oddzwonimy" z automatycznym zapisem zgłoszenia w CRM i rezerwacją terminu.
- **Oszczędność:** Szacunek: zależy od liczby połączeń; do policzenia z logu centrali telefonicznej klienta w pilotażu.
- **Przykłady:** brak sprawdzonego przykładu w polskich MŚP.
- **Źródła:** [CallRail - missed calls](https://www.callrail.com/blog/missed-calls-costing-your-business).

### G8. Te same pytania klientów w kółko

- **Objawy:** "Ile kosztuje?", "Jaki termin?", "Gdzie jest moje zamówienie?". Właściciel odpowiada ręcznie na to samo codziennie.
- **Koszt:** McKinsey: zastosowanie generatywnej AI w obsłudze klienta może zwiększyć produktywność o 30-45% kosztów tej funkcji (szacunek modelowy, nie pomiar z MŚP).
- **Rozwiązanie:** Asystent AI na stronie, uczony na materiałach firmy, z przekazaniem do człowieka przy sprawie nietypowej; zapis rozmów do CRM.
- **Oszczędność:** NBER (5179 agentów): +14% rozwiązanych spraw na godzinę, +34% u początkujących.
- **Przykłady:** Otodom Concierge łączy AI z ludzkimi ekspertami: w pierwszym miesiącu ekspert Otodom wykonali około 850 rozmów i wysłali prawie 20 000 dopasowanych ofert (informacja od Otodom).
- **Źródła:** [McKinsey](https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier); [NBER](https://www.nber.org/papers/w31161); [Otodom - czy AI zastąpi doradców](https://media.otodom.pl/czy-ai-zastapi-doradcow-nieruchomosci-otodom-udowadnia-ze-jeszcze-dlugo-nie).

### G9. Ręczne ofertowanie i wyceny

- **Objawy:** Każda oferta powstaje od zera, kopiowana z poprzedniej. Wycena zajmuje wieczór, odpowiedź przychodzi po tygodniu.
- **Koszt:** Przykład firmy architektury wnętrz (30+ osób, 6-10 przetargów miesięcznie): wstępna analiza dokumentów przetargowych zajmowała szacunkowo 80-96 godzin miesięcznie. Źródło sprzedawcy (HimiTek), szacunek własny firmy, po 6 tygodniach testów.
- **Rozwiązanie:** Generator ofert: formularz z parametrami, cennik i szablony, wynik w PDF w kilka minut; AI wypełnia pozycje z opisu klienta; człowiek zatwierdza.
- **Oszczędność:** w tym samym przypadku około 72 godzin miesięcznie (szacunek firmy, nie audyt).
- **Przykłady:** anonimowa firma architektury wnętrz (HimiTek). Dla firm budowlanych polskie blogi narzędziowe opisują skracanie czasu ofertowania, ale bez liczb możliwych do zweryfikowania.
- **Źródła:** [DEV.to - case study HimiTek](https://dev.to/hieuluong/case-study-how-an-interior-architecture-firm-saved-72-hours-per-month-with-an-ai-agent-for-tender-170p).

### G10. Klienci płacą po terminie

- **Objawy:** Faktury przeterminowane, ręczne maile z przypomnieniem, niezręczne rozmowy.
- **Koszt:** BIK (lipiec 2026): 87% przedsiębiorców deklaruje opóźnienia w płatnościach od klientów; 53,3% firm ma należności przeterminowane ponad 30 dni, prawie 29% czeka ponad 60 dni; 74% firm z przeterminowanymi należnościami mówi o negatywnym wpływie na biznes (ta ostatnia liczba bez wskazanego badania w artykule). Dun & Bradstreet, II kw. 2025: 85,52% należności zapłacono w terminie, 3,08% to opóźnienia powyżej 121 dni.
- **Rozwiązanie:** Automatyczne przypomnienia (e-mail, SMS) wg harmonogramu, panel należności, wezwanie do zapłaty generowane jednym kliknięciem.
- **Oszczędność:** Szacunek: kilka godzin miesięcznie na windykację miękką w małej firmie; oszczędność finansowa zależy od skali należności. Uzasadnienie: brak źródła z pomiarem efektu przypomnień.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [bank.pl - BIK o opóźnionych przelewach](https://bank.pl/?p=553376); [D&B - raport należności II kw. 2025](https://www.dnb.com/pl-pl/blog/dane/raport-naleznosci-q2-2025.html).

### G11. Fakturowanie, obieg faktur i KSeF

- **Objawy:** Faktury w mailu, na papierze i w KSeF jednocześnie; ręczne opisywanie kosztów.
- **Koszt:** Manualne przetwarzanie faktury: średnio 15-16 USD i około 15 minut; automatyczne 3-5 USD i poniżej 5 minut (zestawienie Resolvepay cytujące IOFM i Levvel Research; dane amerykańskie, źródło sprzedawcy). 62% kosztów obiegu faktur przy ręcznym procesie to praca (APQC, według tego samego zestawienia). Terminy KSeF: od 1 lutego 2026 duzi podatnicy (sprzedaż powyżej 200 mln zł), od 1 kwietnia 2026 pozostali, od 1 stycznia 2027 najmniejsi (sprzedaż do 10 tys. zł miesięcznie); od 2027 kończy się okres łagodzenia kar za błędy techniczne.
- **Rozwiązanie:** Integracja CRM i oferty z fakturowaniem (w tym KSeF), automatyczne odczytywanie faktur kosztowych i podpowiadanie opisu.
- **Oszczędność:** Z powyższego zestawienia: spadek kosztu faktury z 15-16 do 3-5 USD; w warunkach polskich "do ustalenia w rozmowie" po poznaniu obecnych narzędzi.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Resolvepay - cost per invoice](https://resolvepay.com/blog/13-statistics-that-quantify-cost-per-invoice-in-manual-vs-automated-flows); [Infor - KSeF terminy](https://ksiegowosc.infor.pl/wiadomosci/7577102,ksef-w-2026-roku-obowiazkowy-jakie-obowiazki-ksef-i-dla-kogo-w-2027.html).

### G12. RODO: zgody, umowy powierzenia, dane w arkuszach

- **Objawy:** Dane klientów w wielu plikach, brak rejestru zgód, brak umowy z dostawcą systemu.
- **Koszt:** PARP (artykuł o CRM i zgodach): dostawca CRM w modelu SaaS to podmiot przetwarzający i wymaga pisemnej umowy powierzenia (art. 28). Przytoczone kary: około 5 mln zł (sprawa Fortum, brak nadzoru nad podmiotem przetwarzającym), 900 tys. EUR (CNIL wobec SOLOCAL, brak dowodu zgody). Kary z innych krajów i firm dużych, więc dla MŚP to ilustracja ryzyka, nie prognoza.
- **Rozwiązanie:** Aplikacja z rejestrem zgód, historią kontaktów, funkcją usunięcia i eksportu danych na żądanie oraz kontrolą uprawnień.
- **Oszczędność:** Szacunek: czas na obsługę żądań (dostęp, usunięcie) spada z szukania po plikach do kilku minut; źródło nie mierzy tego.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [PARP - oprogramowanie CRM, dane klientów i zgody](https://www.parp.gov.pl/component/content/article/89583:oprogramowanie-crm-jak-prawidlowo-zarzadzac-danymi-klientow-i-zgodami-marketingowymi).

### G13. Wiedza w głowie jednej osoby i odejście pracownika

- **Objawy:** Tylko jedna osoba wie, jak wycenić, kto jest klientem, gdzie są pliki. Odejście = reset.
- **Koszt:** PARP/BGK: aktywnie używa CRM tylko 2,3% mikroprzedsiębiorstw i 8,7% małych firm w Polsce, czyli większość trzyma kontakty w arkuszach i skrzynkach. Artykuł Firmao (źródło sprzedawcy, bez liczb) opisuje ryzyko utraty umów i ustaleń z klientami po odejściu handlowca.
- **Rozwiązanie:** CRM jako własność firmy: historia kontaktów, notatki, zadania, uprawnienia i dziennik dostępu; eksport zablokowany dla ról bez uprawnień.
- **Oszczędność:** Szacunek: trudny do wyrażenia w godzinach; to ochrona przed utratą bazy. Uzasadnienie: brak źródła z liczbą strat.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [PARP - CRM](https://www.parp.gov.pl/component/content/article/89583:oprogramowanie-crm-jak-prawidlowo-zarzadzac-danymi-klientow-i-zgodami-marketingowymi); [PAP/Firmao - kontakty w arkuszach](https://www.pap.pl/mediaroom/firma-rosnie-kontakty-z-klientami-tona-w-arkuszach-kiedy-przychodzi-czas-na-system-crm).

### G14. Brak raportów, decyzje "na wyczucie"

- **Objawy:** Nie wiadomo, które źródło leadów się opłaca, ile trwa sprzedaż, ile zarabia dany typ zlecenia.
- **Koszt:** PIE: 72% polskich MŚP nie zainwestowało w 2025 w procesy zarządcze i kapitał organizacyjny i nie planuje tego w 2026. To wskaźnik skali zjawiska, nie koszt.
- **Rozwiązanie:** Panel z kilkoma kluczowymi wskaźnikami budowany z danych, które firma już ma (CRM, faktury, kalendarz), z raportem co tydzień do skrzynki.
- **Oszczędność:** Szacunek: raport składany ręcznie co tydzień to zwykle kilka godzin; po automatyzacji minuty. Uzasadnienie: założenie, że raport bierze dane z 2-3 źródeł, do potwierdzenia w rozmowie.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [XYZ/PAP - raport PIE o MŚP i AI](https://xyz.pl/dzieje-sie/polskie-msp-na-europejskim-szarym-koncu-co-trzecia-firma-nie-wdrozyla-ai-przez-brak-kompetencji-3312).

### G15. "Chcemy AI, ale nie wiemy od czego zacząć"

- **Objawy:** Firma słyszy o AI, ale nie ma osoby od technologii, boi się kosztów i wycieku danych.
- **Koszt:** PIE: około 7% polskich MŚP używa AI (średnia UE 35%); prawie 28% MŚP nie wdrożyło AI z braku kompetencji. Inny raport PIE: z AI korzysta 16% mikro i 15% małych firm (metody pomiaru różnią się, więc wyniki są niespójne); 77% firm niekorzystających nie planuje wdrożenia, dopóki nie będzie to konieczne; koszt jest główną barierą dla około jednej piątej firm niekorzystających.
- **Rozwiązanie:** Zaczynać od jednego konkretnego problemu z mierzalnym wynikiem (np. czas odpowiedzi na zapytanie), a nie od "wdrożenia AI".
- **Oszczędność:** Nie dotyczy (to ścieżka wejścia).
- **Przykłady:** badania PIE.
- **Źródła:** [XYZ/PAP - PIE o MŚP](https://xyz.pl/dzieje-sie/polskie-msp-na-europejskim-szarym-koncu-co-trzecia-firma-nie-wdrozyla-ai-przez-brak-kompetencji-3312); [PIE - AI w firmach (wrzesień 2025)](https://pie.net.pl/wp-content/uploads/2025/09/2025-09-22_Z-AI-korzysta-mniej-niz-co-szosta-firma-w-Polsce-a-pozostale-nie-planuja-jej-wdrazac-1.pdf).

---

## Biura nieruchomości

Kontekst branży: według raportu NAR (2026) prawie połowa agentów używa AI codziennie (23%) lub co tydzień (25%), a 81% jako główny cel nowych technologii wskazuje oszczędność czasu. Dane z USA, ale narzędzia i problemy są podobne. CRM "często" używa tylko 46% agentów. Największe bariery: krzywa uczenia (63%) i koszt (59%).
Źródła: [NAR - Realtors adopt technology](https://www.nar.realtor/newsroom/realtors-adopt-technology-to-save-time-and-improve-the-client-experience-nar-report-finds); [NAR - tech agents rely on most in 2026](https://www.nar.realtor/news/real-estate-news/technology/the-tech-real-estate-agents-rely-on-most-in-2026).

### N1. Leady z portali bez odpowiedzi

- **Objawy:** Zapytania z Otodom, OLX, Gratki wpadają na jedną skrzynkę lub na telefon agenta, który jest na prezentacji. Parafraza: "Płacę za portal, a połowy zapytań nikt nie obsłużył".
- **Koszt:** Brak polskiego badania mierzącego odsetek nieobsłużonych zapytań z portali. Dane ogólne: HubSpot, 47% firm nie odpowiedziało wcale na lead (badanie ogólne, nie nieruchomości); Workato, średnio prawie 12 godzin na odpowiedź mailem. Szacunek dla biur: koszt to opłacone ogłoszenia, które nie zamieniają się w prezentacje.
- **Rozwiązanie:** Zbieranie zapytań ze wszystkich portali do jednego CRM, natychmiastowa odpowiedź z informacją o ofercie i propozycją terminów, przypisanie do agenta z alertem, eskalacja po X minutach.
- **Oszczędność:** Workato: firmy z narzędziami do kierowania leadów odpowiadały 3 godziny 32 minuty wobec prawie 13 godzin bez nich. Dla biur do ustalenia w pilotażu.
- **Przykłady:** Otodom Concierge (portal sam dopasowuje oferty do kupujących: około 850 rozmów i prawie 20 000 ofert w pierwszym miesiącu) - pokazuje, że rynek idzie w stronę szybkiej, spersonalizowanej odpowiedzi.
- **Źródła:** [HubSpot](https://blog.hubspot.com/sales/average-lead-response-time-sales-data); [Workato](https://www.workato.com/the-connector/lead-response-time-study/); [Otodom](https://media.otodom.pl/czy-ai-zastapi-doradcow-nieruchomosci-otodom-udowadnia-ze-jeszcze-dlugo-nie).

### N2. Czas reakcji na zapytanie kupującego lub najemcy

- **Objawy:** Klient pisze do kilku ogłoszeń naraz; kto odpowie pierwszy, ten umawia prezentację.
- **Koszt:** Cytowane przez Workato badanie Harvard Business Review: szansa na kwalifikację leada spada o 400% przy wydłużeniu reakcji z 5 do 10 minut. Dane z innych branż niż nieruchomości.
- **Rozwiązanie:** Asystent AI odpowiadający w sekundach (dostępność, cena, zdjęcia, link do rezerwacji prezentacji w kalendarzu agenta).
- **Oszczędność:** Szacunek: odpowiedź w sekundach zamiast godzin; efekt na liczbę prezentacji do pomiaru w pilotażu.
- **Przykłady:** brak sprawdzonego przykładu w polskim biurze.
- **Źródła:** [Workato](https://www.workato.com/the-connector/lead-response-time-study/).

### N3. Ręczne wystawianie ofert na wiele portali

- **Objawy:** Ta sama oferta wpisywana osobno do Otodom, OLX, Morizon, strony biura i na Facebooka; zmiana ceny w pięciu miejscach; "martwe" oferty, które już się sprzedały.
- **Koszt:** Brak źródła z czasem na ofertę. Szacunek: kilkanaście minut na portal na ofertę (samo przepisywanie i dodawanie zdjęć), pomnożone przez liczbę ofert i portali.
- **Rozwiązanie:** Jedna baza ofert z jednokrotnym wprowadzeniem; eksport lub integracja z portalami (tam, gdzie portal udostępnia import), automatyczna aktualizacja ceny i statusu.
- **Oszczędność:** Szacunek, patrz wyżej. Techniczna możliwość integracji zależy od udostępnionego przez portal importu i do ustalenia w rozmowie.
- **Przykłady:** brak sprawdzonego przykładu z liczbami (na rynku są gotowe systemy dla biur, np. CRM nieruchomości; wybór gotowca opisuje pytanie P23).
- **Źródła:** brak (szacunek).

### N4. Opisy ofert

- **Objawy:** Agent pisze opis od zera, niespójny styl, opisy kopiowane między ofertami.
- **Koszt:** NAR (2026): wśród agentów używających AI najczęstsze zastosowanie to pisanie opisów ofert (75%), potem posty w mediach społecznościowych (56%) i maile (52%). Czyli ten problem jest powszechny i już częściowo rozwiązywany ogólnymi narzędziami AI.
- **Rozwiązanie:** Generator opisu na bazie danych oferty (metraż, piętro, stan, okolica), w stylu biura, z kontrolą zakazanych sformułowań; wersje na portal, social media i do maila.
- **Oszczędność:** NAR nie podaje czasu. Szacunek: z kilkudziesięciu minut do kilku na ofertę (wersja do edycji przez agenta).
- **Przykłady:** NAR (statystyki użycia).
- **Źródła:** [NAR](https://www.nar.realtor/newsroom/realtors-adopt-technology-to-save-time-and-improve-the-client-experience-nar-report-finds).

### N5. Umowy pośrednictwa i dokumenty

- **Objawy:** Umowa z Worda, ręcznie wpisywane dane, brak kontroli, która umowa wygasa, skany w mailach.
- **Koszt:** NAR (2026): 79% agentów często używa e-podpisu, czyli to norma, a nie nowość. Brak źródła z czasem dla polskich biur; szacunek: kilkanaście minut na umowę na wypełnienie i wysłanie.
- **Rozwiązanie:** Generator umowy z danych klienta i oferty w CRM, wysyłka do podpisu elektronicznego, alert o końcu umowy wyłączności.
- **Oszczędność:** Szacunek, jak wyżej.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [NAR - tech agents rely on](https://www.nar.realtor/news/real-estate-news/technology/the-tech-real-estate-agents-rely-on-most-in-2026).

### N6. Prezentacje i materiały dla klienta

- **Objawy:** Każda prezentacja oferty przygotowywana ręcznie (PDF, zdjęcia, mapa okolicy).
- **Koszt:** Brak źródła. Szacunek: kilkadziesiąt minut na prezentację w PDF, gdy robiona w edytorze ręcznie.
- **Rozwiązanie:** Generator prezentacji PDF / strony oferty jednym kliknięciem z bazy ofert, w identyfikacji biura.
- **Oszczędność:** Szacunek: do kilku minut na prezentację.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** brak (szacunek).

### N7. Follow-up kupujących i sprzedających

- **Objawy:** Po prezentacji brak kontaktu, "odezwę się" bez notatki; sprzedający nie wie, co się dzieje z ofertą.
- **Koszt:** NAR (2026): wśród użytkowników AI 52% używa jej do maili i follow-upów, więc to uznana potrzeba. Strat nie umiem policzyć ze źródła.
- **Rozwiązanie:** Zadania po prezentacji (SMS z pytaniem o wrażenia, sekwencja przypomnień) i szkic wiadomości przygotowany przez AI do zatwierdzenia.
- **Oszczędność:** Szacunek: minuty na klienta zamiast kilkunastu.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [NAR](https://www.nar.realtor/newsroom/realtors-adopt-technology-to-save-time-and-improve-the-client-experience-nar-report-finds).

### N8. Raporty dla właścicieli nieruchomości

- **Objawy:** Właściciel co tydzień dzwoni z pytaniem "co z moim mieszkaniem"; agent ręcznie zbiera liczby wyświetleń i zapytań z portali.
- **Koszt:** Brak źródła z czasem. Szacunek: 15-30 minut na raport na ofertę, jeśli składany ręcznie z kilku portali.
- **Rozwiązanie:** Automatyczny cotygodniowy raport (wyświetlenia, zapytania, prezentacje, opinie kupujących, rekomendacja ceny) wysyłany mailem lub linkiem do panelu właściciela.
- **Oszczędność:** Szacunek: raport składa się sam; czas agenta na komentarz.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** brak (szacunek).

### N9. Kalendarz prezentacji i brak klientów na pokazach

- **Objawy:** Agent umawia pokazy telefonicznie, terminy się nakładają, klient nie przychodzi.
- **Koszt:** Dane ogólne o niestawianiu się na umówione terminy: w polskim badaniu pacjentów 14% użytkowników ochrony zdrowia nie stawiło się bez odwołania, głównie z zapomnienia (42,3%); w innych badaniach przypomnienia ze zdzwonieniem zmniejszały odsetek o 50%. To inna branża, ale mechanizm (zapomnienie) jest uniwersalny.
- **Rozwiązanie:** Samodzielna rezerwacja terminów prezentacji z kalendarza agenta, przypomnienia SMS dzień i 2 godziny przed, łatwe odwołanie.
- **Oszczędność:** Źródło medyczne: przypomnienia plus telefon zmniejszyły niestawiennictwo o 50% (badanie cytowane w pracy Med Sci Monit); dla nieruchomości szacunek.
- **Przykłady:** brak przykładu z nieruchomości.
- **Źródła:** [Med Sci Monit 2026 - no-show w Polsce](https://medscimonit.com/abstract/full/idArt/951944).

### N10. Rozliczanie prowizji

- **Objawy:** Prowizje w Excelu, spory o podział, opóźnienia w wypłatach, ręczne liczenie z uwzględnieniem współpracy między agentami.
- **Koszt:** Brak źródła. Szacunek: liczenie ręczne co miesiąc to godziny pracy właściciela lub księgowej plus ryzyko błędu (patrz G4: audyty arkuszy znajdują błędy w 86-91%).
- **Rozwiązanie:** Moduł prowizji: reguły podziału (agent, współpraca, biuro), automatyczny wyliczony statement dla każdego agenta, powiązanie z transakcją w CRM.
- **Oszczędność:** Szacunek: z godzin do minut miesięcznie; do potwierdzenia po poznaniu reguł biura.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Panko](https://arxiv.org/pdf/0802.3457.pdf).

### N11. Baza klientów w Excelu

- **Objawy:** Każdy agent ma własny arkusz; klient dzwoni do dwóch agentów; nikt nie wie, kogo już obsłużono.
- **Koszt:** PARP/BGK: aktywny CRM ma tylko 2,3% mikrofirm i 8,7% małych firm w Polsce. Audyty arkuszy: błędy w 86-91% (Panko).
- **Rozwiązanie:** Wspólny CRM z deduplikacją, historią kontaktów, dopasowaniem klienta do ofert (kupujący szuka 3 pokoi na Mokotowie, system podsuwa nową ofertę).
- **Oszczędność:** Szacunek: unikanie dublowania kontaktów i szukania historii; wartość największa przy dopasowaniu nowych ofert do istniejącej bazy.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [PARP - CRM](https://www.parp.gov.pl/component/content/article/89583:oprogramowanie-crm-jak-prawidlowo-zarzadzac-danymi-klientow-i-zgodami-marketingowymi); [Panko](https://arxiv.org/pdf/0802.3457.pdf).

### N12. Odejście agenta z bazą klientów

- **Objawy:** Agent odchodzi do konkurencji i zabiera kontakty z prywatnego telefonu i arkusza. Parafraza: "Połowa mojej bazy wyszła razem z nim".
- **Koszt:** Brak badania liczbowego. Artykuł branżowy Firmao (źródło sprzedawcy, bez liczb) opisuje utratę umów i ustaleń po odejściu handlowca. Dodatkowo RODO: nieuporządkowane kopie danych (prywatne telefony, skrzynki) to jeden z typowych błędów biur nieruchomości (opis Legiscope).
- **Rozwiązanie:** Dane klientów tylko w CRM firmy, kontakt z klientem przez numer i skrzynkę firmową (zapis w CRM), uprawnienia agenta do własnych klientów, blokada masowego eksportu, dziennik dostępu.
- **Oszczędność:** Nie liczymy w godzinach; to ochrona przed utratą bazy. Aspekty prawne (umowa o zakazie konkurencji) do konsultacji z prawnikiem.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [PAP/Firmao](https://www.pap.pl/mediaroom/firma-rosnie-kontakty-z-klientami-tona-w-arkuszach-kiedy-przychodzi-czas-na-system-crm); [Legiscope - RODO w biurze nieruchomości](https://www.legiscope.com/blog/rodo-biuro-nieruchomosci.html).

### N13. RODO i AML w biurze nieruchomości

- **Objawy:** Skany dowodów rozsyłane mailem całemu zespołowi, jedna zgoda "na wszystko", brak polityki retencji.
- **Koszt:** Legiscope (blog firmy doradczej, nie źródło urzędowe): typowe błędy to kopiowanie dowodów domyślnie, zbiorcza zgoda na usługę i marketing, zdjęcia ofert ujawniające dane osobowe, używanie prywatnych telefonów jako archiwum. Zgłoszenie naruszenia w 72 godziny; odpowiedź na żądanie osoby w miesiąc. Kary z art. 83 RODO do 20 mln EUR lub 4% obrotu (maksimum, nie typowa kara dla biura). Biura są instytucjami obowiązanymi w rozumieniu ustawy AML.
- **Rozwiązanie:** Moduł zgód i dokumentów w CRM: oddzielne zgody (usługa, marketing), czas przechowywania skanów, dostęp tylko dla uprawnionych, rejestr żądań.
- **Oszczędność:** Szacunek: mniej ryzyka niż czasu; szczegóły prawne do konsultacji z prawnikiem klienta.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Legiscope](https://www.legiscope.com/blog/rodo-biuro-nieruchomosci.html); [PARP - CRM i zgody](https://www.parp.gov.pl/component/content/article/89583:oprogramowanie-crm-jak-prawidlowo-zarzadzac-danymi-klientow-i-zgodami-marketingowymi).

---

## Budowlanka i wykończenia

### B1. Wyceny i kosztorysy powstają zbyt wolno

- **Objawy:** Klient dzwoni, ekipa jest na budowie, wycena wychodzi po tygodniu, klient już ma ofertę od innej firmy. Parafraza: "Wyceniam wieczorami, w weekend".
- **Koszt:** Brak polskiego badania z liczbą. Przypadek zagraniczny: firma architektury wnętrz oszacowała 80-96 godzin miesięcznie ręcznej pracy nad dokumentacją ofertową (źródło sprzedawcy, patrz G9).
- **Rozwiązanie:** Kalkulator wyceny: klient wypełnia formularz (metraż, zakres, standard), cennik i normy firmy dają wycenę wstępną w kilka minut; AI pomaga odczytać zakres z opisu lub zdjęć; człowiek zatwierdza.
- **Oszczędność:** HimiTek (przypadek G9): około 72 godzin miesięcznie, szacunek firmy. Dla wykończeniówki do oszacowania po poznaniu cennika.
- **Przykłady:** [case study HimiTek](https://dev.to/hieuluong/case-study-how-an-interior-architecture-firm-saved-72-hours-per-month-with-an-ai-agent-for-tender-170p).
- **Źródła:** j.w.

### B2. Harmonogram ekip, materiały i protokoły

- **Objawy:** Plan ekip w głowie szefa, zdjęcia z budowy w prywatnych telefonach, spory o to, co było ustalone.
- **Koszt:** Brak źródła z liczbą. Szacunek: dotyczy każdej firmy z kilkoma równoległymi zleceniami, a mechanizm przełączania się między narzędziami jest opisany w G1.
- **Rozwiązanie:** Aplikacja zleceń: harmonogram, zdjęcia przypisane do zlecenia, protokół odbioru z podpisem klienta na telefonie, lista zakupów materiałów.
- **Oszczędność:** Szacunek: mniej telefonów organizacyjnych, mniej sporów; do zmierzenia w pilotażu.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Asana - praca o pracy](https://asana.com/resources/why-work-about-work-is-bad).

---

## Gastronomia i catering

### C1. Niewykorzystane rezerwacje (no-show)

- **Objawy:** Stolik zarezerwowany na 8 osób, nikt nie przychodzi.
- **Koszt:** Ankieta Elavon: 71% konsumentów przyznaje, że nie zawsze przychodzi na rezerwację lub odwołuje ją z wyprzedzeniem. Bezprawnik (listopad 2026), na danych POSbistro: mediana rachunku 133,59 zł; 50 niezrealizowanych rezerwacji miesięcznie to potencjalnie prawie 6,7 tys. zł utraconej sprzedaży (potencjał przychodu, nie zysk; nagłówek artykułu podaje 5,7 tys., liczby w tekście nie są spójne).
- **Rozwiązanie:** Rezerwacje online z potwierdzeniem SMS, przypomnieniem i linkiem do odwołania; opcjonalnie zadatek przy dużych grupach.
- **Oszczędność:** Źródło medyczne (Med Sci Monit): 42,3% niestawiających się nie przyszło z zapomnienia, więc przypomnienia trafiają w główną przyczynę.
- **Przykłady:** brak sprawdzonego przykładu z liczbami.
- **Źródła:** [Bezprawnik - restauracje tracą przez nieodwołane rezerwacje](https://bezprawnik.pl/restauracje-traca-nawet-57-tys-zlotych-miesiecznie-przez-nieodwolane-rezerwacje/); [Med Sci Monit](https://medscimonit.com/abstract/full/idArt/951944).

### C2. Zamówienia cateringowe przez telefon, maila i Messengera

- **Objawy:** Zamówienia w trzech kanałach, ręczne przepisywanie do zestawienia produkcyjnego, pomyłki w liczbie porcji i alergenach.
- **Koszt:** Brak źródła. Szacunek: mechanizm przepisywania danych opisany w G3, a częstość błędów w ręcznych arkuszach w G4.
- **Rozwiązanie:** Formularz zamówień z kalkulacją, automatyczna lista produkcyjna i zakupowa, potwierdzenie i faktura generowane z zamówienia.
- **Oszczędność:** Szacunek: skraca się przepisywanie zamówienia do zera; do ustalenia po poznaniu procesu.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Panko](https://arxiv.org/pdf/0802.3457.pdf).

---

## E-commerce

### E1. Porzucone koszyki

- **Objawy:** Dużo wejść, mało zakupów, klient odchodzi przy kasie.
- **Koszt:** Baymard (średnia z 50 badań, USA): 70,22% koszyków porzucanych. Powody (po odjęciu 42% "tylko przeglądam"): zbyt wysokie dodatkowe koszty 40%, zbyt wolna dostawa 20%, brak zaufania do strony 19%, przymus założenia konta 18%, zbyt długi lub skomplikowany checkout 17%, błędy strony 17%.
- **Rozwiązanie:** Uproszczenie checkoutu, zakup bez konta, widoczny koszt całkowity na początku, automatyczne przypomnienie o koszyku (mail/SMS).
- **Oszczędność:** Baymard nie podaje efektu poszczególnych zmian w tym zestawieniu; efekt do zmierzenia testem A/B.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Baymard - cart abandonment rate](https://baymard.com/lists/cart-abandonment-rate).

### E2. Obsługa pytań i zwrotów

- **Objawy:** "Gdzie jest paczka?", "jak zwrócić?" - dziesiątki takich wiadomości dziennie.
- **Koszt:** McKinsey: obsługa klienta ma największy potencjał generatywnej AI (30-45% kosztów funkcji, szacunek modelowy). NBER: +14% rozwiązanych spraw na godzinę przy asystencie AI.
- **Rozwiązanie:** Asystent AI połączony ze statusami zamówień i zasadami zwrotów, przekazujący trudne sprawy człowiekowi.
- **Oszczędność:** NBER: +14% (średnio), +34% u mniej doświadczonych agentów.
- **Przykłady:** badanie NBER.
- **Źródła:** [NBER](https://www.nber.org/papers/w31161); [McKinsey](https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier).

---

## Gabinety (medyczne, kosmetyczne, terapeutyczne)

### Z1. Pacjenci i klienci nie przychodzą na wizyty

- **Objawy:** Puste godziny w grafiku, które mogły pójść do kogoś innego.
- **Koszt:** Badanie CAWI (n=1162, sierpień 2025, Polska): 14% korzystających z opieki zdrowotnej nie stawiło się na wizytę bez odwołania. Powody: zapomnienie (42,3%), brak możliwości dodzwonienia się do placówki (27,5%), pogorszenie zdrowia (23,9%). NFZ odnotował ponad 1,3 mln niewykorzystanych wizyt w 2024 r. (40 monitorowanych świadczeń).
- **Rozwiązanie:** Rezerwacja online, przypomnienia SMS 7 dni i dzień przed, odwołanie jednym kliknięciem, automatyczne zwalnianie i oferowanie terminu liście oczekujących.
- **Oszczędność:** W pracy cytowane są badania, w których przypomnienia plus telefon zmniejszyły niestawiennictwo o 50%; 62,5% respondentów popiera SMS-y przypominające. Medicover odzyskał około 20% czasu lekarzy dzięki nadmiarowemu umawianiu i modelom predykcyjnym (wypowiedź w artykule związanym z kampanią, źródło promocyjne).
- **Przykłady:** Medicover (link niżej); centralna e-rejestracja (Centrum e-Zdrowia) wysyła przypomnienia 7 dni i dzień przed wizytą od 2026 r.
- **Źródła:** [Med Sci Monit](https://medscimonit.com/abstract/full/idArt/951944); [XYZ - no-show pod lupą](https://xyz.pl/no-show-pod-lupa-branza-medyczna-zacheca-pacjentow-do-odwolywania-wizyt-z-wyprzedzeniem/).

### Z2. Telefon rejestracji nie wytrzymuje

- **Objawy:** Rejestratorka odbiera telefon i obsługuje pacjenta przy okienku jednocześnie; pacjenci nie mogą się dodzwonić.
- **Koszt:** Polskie badanie CAWI: 27,5% niestawiających się wskazało brak możliwości dodzwonienia się do placówki jako powód. Dodatkowo CallRail: 28% połączeń do firm jest nieodebranych (ogólnie).
- **Rozwiązanie:** Samoobsługowa rejestracja i asystent AI na czat/WhatsApp do spraw prostych (godziny, cennik, termin, odwołanie), z połączeniem do osoby w sprawach nietypowych.
- **Oszczędność:** Szacunek: odciążenie telefonu w sprawach rutynowych; do zmierzenia z logu połączeń. Dane medyczne to dane szczególnej kategorii (RODO), co wymaga osobnych ustaleń (pytanie P12).
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Med Sci Monit](https://medscimonit.com/abstract/full/idArt/951944); [CallRail](https://www.callrail.com/blog/missed-calls-costing-your-business).

---

## Szkoły językowe

### S1. Obecności, płatności i rozliczanie lektorów

- **Objawy:** Dziennik w Excelu, płatności sprawdzane ręcznie w banku, godziny lektorów liczone na koniec miesiąca.
- **Koszt:** Brak źródła dla szkół językowych. Szacunek: dotyczy ręcznego łączenia kilku arkuszy (G3, G4), co przy dziesiątkach grup oznacza kilka godzin miesięcznie, a każdy błąd to spór z lektorem lub rodzicem.
- **Rozwiązanie:** Panel szkoły: grupy, obecności z telefonu lektora, status płatności, automatyczne przypomnienia o opłacie i rozliczenie godzin lektora.
- **Oszczędność:** Szacunek; do ustalenia po poznaniu liczby grup. Przypomnienia o płatnościach: patrz G10.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [BIK o opóźnionych płatnościach](https://bank.pl/?p=553376).

### S2. Zapytania o kurs i zapisy

- **Objawy:** Rodzic lub kursant pisze po godzinach; wolne miejsca w grupach zmieniają się codziennie.
- **Koszt:** Mechanizm jak w G6 (czas reakcji). Brak konkretnych danych dla szkół.
- **Rozwiązanie:** Asystent AI na stronie: test poziomu, propozycja grupy, wolne miejsca, zapis i płatność online.
- **Oszczędność:** Szacunek; do zmierzenia w pilotażu.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Workato](https://www.workato.com/the-connector/lead-response-time-study/).

---

## Księgowość i biura rachunkowe

### K1. Zbieranie dokumentów od klientów

- **Objawy:** Co miesiąc dziesiątki maili z zaległymi fakturami, przypominanie telefonem, dokumenty w złej jakości.
- **Koszt:** Dane o obiegu faktur: ręczne przetwarzanie około 15 minut na fakturę, automatyczne poniżej 5 minut (Resolvepay, dane z USA).
- **Rozwiązanie:** Portal klienta do wgrywania dokumentów, automatyczne przypomnienia i odczyt danych z faktur przez AI z kontrolą człowieka.
- **Oszczędność:** Z zestawienia: 15 minut do poniżej 5 minut na fakturę (USA, źródło sprzedawcy); dla polskich biur do ustalenia w rozmowie.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Resolvepay](https://resolvepay.com/blog/13-statistics-that-quantify-cost-per-invoice-in-manual-vs-automated-flows).

### K2. Przygotowanie klientów do KSeF

- **Objawy:** Klienci pytają, co mają zrobić; biuro tłumaczy to samo w kółko.
- **Koszt:** Obowiązek KSeF obejmuje od 1 kwietnia 2026 wszystkich poza najmniejszymi (od 1 stycznia 2027). Kar za błędy techniczne nie ma jeszcze do końca 2026, od 2027 są.
- **Rozwiązanie:** Asystent AI wyjaśniający KSeF na materiałach biura, checklista wdrożenia dla klienta i monitor statusu każdego klienta.
- **Oszczędność:** Szacunek: odciążenie z powtarzalnych pytań; do zmierzenia.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Infor - KSeF](https://ksiegowosc.infor.pl/wiadomosci/7577102,ksef-w-2026-roku-obowiazkowy-jakie-obowiazki-ksef-i-dla-kogo-w-2027.html).

---

## Transport

### T1. Dokumenty przewozowe (CMR) i opóźnione fakturowanie

- **Objawy:** Papierowe listy przewozowe wracają po tygodniach, faktura czeka na podpisany oryginał.
- **Koszt:** Analiza SIRA Consulting dla duńskiego ministerstwa transportu (cytowana przez Trans.info): obsługa papierowego CMR około 23 minuty i 15,61 zł na dokument, e-CMR około 9 minut i 6,11 zł. Przy papierze zapłata może się opóźnić nawet do 3 miesięcy (około 111 dni z doręczeniem kurierskim). Wg wniosku Komisji Europejskiej: UE oszczędza 75-102 mln godzin administracyjnych rocznie. Mały przewoźnik z 3 pojazdami może spędzać 5-8 godzin tygodniowo na dokumentach (szacunek publikacji sponsorowanej EleFleet, wynik rozmów z przewoźnikami, nie badanie).
- **Rozwiązanie:** E-CMR i aplikacja kierowcy (zdjęcie dokumentu, podpis, automatyczny wpis do zlecenia i fakturowania).
- **Oszczędność:** Z analizy SIRA: około 14 minut i 9,50 zł na dokument. Wyliczone z jej danych (23 minus 9 minut; 15,61 minus 6,11 zł).
- **Przykłady:** EleFleet (dostawca, źródło sprzedawcy).
- **Źródła:** [Trans.info - e-CMR taniej i szybciej](https://trans.info/pl/ecmr-taniej-i-szybciej-291058); [Trans.info - gdzie ucieka czas przewoźnika (sponsorowany)](https://trans.info/pl/trzy-samochody-dziesiatki-dokumentow-gdzie-naprawde-ucieka-czas-przewoznika-454259).

---

## Usługi (serwis, sprzątanie, instalacje, doradztwo)

### U1. Umawianie terminów i nieodebrane zgłoszenia

- **Objawy:** Zgłoszenie przychodzi, gdy ekipa jest u klienta; oddzwonienie wieczorem, klient już zamówił gdzie indziej.
- **Koszt:** CallRail: 28% połączeń do firm jest nieodebranych. HubSpot: średni czas pierwszej odpowiedzi na lead około 61 godzin.
- **Rozwiązanie:** Formularz i asystent z rezerwacją terminu (dostępności z kalendarza), potwierdzenie i przypomnienie SMS, automatyczne zlecenie dla ekipy.
- **Oszczędność:** Szacunek: do zmierzenia z logu połączeń i liczby zgłoszeń; efekt zależy od obecnego czasu reakcji.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [CallRail](https://www.callrail.com/blog/missed-calls-costing-your-business); [HubSpot](https://blog.hubspot.com/sales/average-lead-response-time-sales-data).

### U2. Zlecenia, zdjęcia i dokumentacja serwisowa rozproszone

- **Objawy:** Zlecenie w kartce, zdjęcia w telefonie, rozliczenie z pamięci.
- **Koszt:** Mechanizm "pracy o pracy" (G1) i błędów w arkuszach (G4). Konkretnych danych dla usług nie mam.
- **Rozwiązanie:** Aplikacja zleceń: zlecenie, zdjęcia przed i po, czas pracy, materiały, podpis klienta, faktura z jednego miejsca.
- **Oszczędność:** Szacunek; do ustalenia w rozmowie.
- **Przykłady:** brak sprawdzonego przykładu.
- **Źródła:** [Asana](https://asana.com/resources/why-work-about-work-is-bad).

---

# Pytania firm

Odpowiedzi ogólne. Gdzie dotyczą flyilo, podane są tylko ustalone warunki (cena 10 / 20 / 30 tys. zł; najpierw robimy, klient płaci, gdy pasuje); reszta jest oznaczona "do ustalenia w rozmowie".

### P1. Ile to kosztuje?

10, 20 albo 30 tys. zł, zależnie od wielkości aplikacji. Dokładną cenę podajemy po rozmowie, zanim zaczniemy pracę. Ewentualne koszty stałe (np. serwer, opłaty za AI) omawiamy razem z ceną.


### P2. Kiedy płacę?

Najpierw robimy, a klient płaci dopiero, gdy gotowa aplikacja mu pasuje. Bez przedpłat, zadatków i umów na start. Jeśli po poprawkach nadal nie odpowiada, klient nic nie płaci.


### P3. Ile trwa wdrożenie?

Ogólnie: proste narzędzia to tygodnie, nie miesiące, ale czas zależy od zakresu i od tego, jak szybko klient dostarcza dane i opinie. Konkretny termin dla Państwa projektu do ustalenia w rozmowie.

### P4. Czy gotowy SaaS nie wystarczy?

Często wystarczy i wtedy warto go użyć. Własne rozwiązanie ma sens, gdy proces firmy jest nietypowy, gdy potrzeba połączyć kilka narzędzi albo gdy gotowe systemy wymuszają zmianę sposobu pracy. Dane z PARP: aktywnie używa CRM tylko 2,3% mikro i 8,7% małych firm, więc w wielu przypadkach pierwszym krokiem jest po prostu wybór dobrego narzędzia. Szczera odpowiedź czatu: "Sprawdzimy, czy nie wystarczy gotowy system". [PARP](https://www.parp.gov.pl/component/content/article/89583:oprogramowanie-crm-jak-prawidlowo-zarzadzac-danymi-klientow-i-zgodami-marketingowymi).

### P5. Kto jest właścicielem kodu i aplikacji?

Klient. Po zapłacie flyilo przekazuje cały kod aplikacji na własność, razem z prawami autorskimi. Przepisy wymagają do tego krótkiej pisemnej umowy przeniesienia praw, którą podpisuje się dopiero wtedy, nie na start. Aplikację można potem rozwijać samemu albo z dowolną firmą.


### P6. Co jeśli flyilo zniknie lub przestanie działać?

Po zapłacie klient ma kod aplikacji na własność, więc może ją utrzymywać i rozwijać z dowolnym wykonawcą. Dobra praktyka: razem z kodem przekazać dokumentację i dostępy do serwera. Szczegóły przekazania (np. hosting na koncie klienta) do ustalenia w rozmowie.


### P7. Czy dane będą zgodne z RODO?

Wykonawca i klient muszą ustalić role. PARP: dostawca systemu przetwarzający dane w imieniu firmy to podmiot przetwarzający i wymagana jest pisemna umowa powierzenia (art. 28); administrator musi też sprawdzić zabezpieczenia dostawcy (art. 32). Zgoda marketingowa (e-mail, SMS) jest osobna. Konkretny model flyilo (umowa powierzenia, lokalizacja danych): do ustalenia w rozmowie. [PARP](https://www.parp.gov.pl/component/content/article/89583:oprogramowanie-crm-jak-prawidlowo-zarzadzac-danymi-klientow-i-zgodami-marketingowymi).

### P8. Gdzie będą przechowywane dane?

Do wyboru: serwer w UE lub kraju. PARP zaleca ustalenie lokalizacji danych i, przy przekazywaniu poza EOG, standardowych klauzul umownych i oceny skutków transferu. Dla projektów flyilo: do ustalenia w rozmowie.

### P9. Czy AI nauczy się na danych moich klientów?

To zależy od dostawcy modelu i ustawień. Dobra praktyka: korzystać z usług, które w warunkach dla firm nie trenują modeli na danych klienta, nie wysyłać zbędnych danych osobowych do modelu i zapisać to w umowie. Który model i jakie ustawienia: do ustalenia w rozmowie.

### P10. Czy AI zastąpi moich pracowników?

Badania pokazują raczej wsparcie: w badaniu NBER asystent AI zwiększył produktywność agentów obsługi o 14%, najbardziej u początkujących (34%), a u doświadczonych efekt był minimalny. Cel: zdjąć powtarzalną pracę, nie zastąpić ludzi. [NBER](https://www.nber.org/papers/w31161).

### P11. A jeśli AI się pomyli?

Może. Dlatego w sprawach ważnych (oferta, cena, umowa) człowiek zatwierdza wynik. Asystent powinien umieć powiedzieć "nie wiem" i przekazać rozmowę człowiekowi. Zakres automatycznych decyzji do ustalenia w rozmowie. Uwaga prawna: PARP wskazuje, że w pełni zautomatyzowane decyzje o istotnych skutkach (np. odrzucenie klienta) podlegają ograniczeniom art. 22 RODO.

### P12. Czy da się zrobić rozwiązanie dla danych wrażliwych (np. zdrowotnych)?

Dane o zdrowiu to szczególna kategoria danych wymagająca dodatkowych zabezpieczeń. Wymaga osobnej analizy i często lokalnego przetwarzania. Czy flyilo to realizuje i na jakich warunkach: do ustalenia w rozmowie.

### P13. Czy aplikacja połączy się z moimi obecnymi narzędziami?

Zwykle tak, jeśli narzędzie ma API lub eksport (poczta, kalendarz Google/Outlook, system fakturowania, WhatsApp, formularze). Portale ogłoszeniowe i niektóre systemy księgowe mogą ograniczać integrację. Lista konkretnych integracji dla projektu: do ustalenia w rozmowie.

### P14. Czy zachowam moje dane z Excela?

Zwykle dane z arkuszy można zaimportować. Przed importem warto oczyścić duplikaty i błędy (audyty arkuszy znajdują błędy w 86-91% arkuszy, Panko). Zakres migracji: do ustalenia w rozmowie. [Panko](https://arxiv.org/pdf/0802.3457.pdf).

### P15. Kto utrzymuje aplikację po wdrożeniu?

Opcje: wykonawca w abonamencie, klient samodzielnie lub inny wykonawca. Utrzymanie obejmuje poprawki, aktualizacje bezpieczeństwa i zmiany po zmianach u dostawców (np. zmiany API portali). Czy flyilo oferuje utrzymanie i za ile: do ustalenia w rozmowie.

### P16. Co jeśli chcę zmian po wdrożeniu?

W praktyce zmiany są normalne (proces firmy się zmienia). Zasady (ile poprawek w cenie, stawka za dodatkowe prace): do ustalenia w rozmowie.

### P17. Jak wygląda szkolenie zespołu?

W badaniu NAR największą barierą wdrażania nowych technologii przez agentów jest krzywa uczenia (63%), więc szkolenie i prostota są ważniejsze niż liczba funkcji. Forma szkolenia flyilo (instrukcja, film, spotkanie): do ustalenia w rozmowie. [NAR](https://www.nar.realtor/newsroom/realtors-adopt-technology-to-save-time-and-improve-the-client-experience-nar-report-finds).

### P18. A jeśli zespół nie będzie chciał z tego korzystać?

To realne ryzyko. Pomaga: włączenie przyszłych użytkowników od początku, start od jednego problemu, który najbardziej ich boli, i jak najmniej dodatkowego klikania. Nie ma na to gwarancji; do omówienia w rozmowie.

### P19. Skąd mam wiedzieć, że to się opłaca?

Przed startem warto ustalić jedną miarę (np. czas odpowiedzi na zapytanie, godziny tygodniowo na oferty, odsetek niestawiających się) i porównać po wdrożeniu. Ponieważ flyilo działa tak, że najpierw robi, a płaci się, gdy pasuje, ocena odbywa się na działającym rozwiązaniu. Szczegóły: do ustalenia w rozmowie.

### P20. Co dokładnie znaczy "najpierw robimy, płacisz, gdy pasuje"?

Opisujesz, czego potrzebujesz, dopytujemy i podajemy cenę. Budujemy pierwszą wersję i pokazujemy działającą aplikację, nie slajdy. Poprawiamy według uwag. Płacisz dopiero za gotową aplikację, która Ci pasuje, i wtedy dostajesz kod na własność. Jeśli nie pasuje, nic nie płacisz. Bez przedpłat, zadatków i umów na start.


### P21. Czy AI jest bezpieczne dla poufnych informacji firmy?

Zależy od konfiguracji: dostęp według ról, szyfrowanie, dziennik dostępu, ograniczenie danych wysyłanych do modelu. Żaden system nie jest w 100% odporny. Konkretne zabezpieczenia: do ustalenia w rozmowie.

### P22. Czy to jest własność firmy, a nie zależność od jednej osoby?

Tak. Po zapłacie kod jest własnością firmy klienta (patrz P5), więc aplikacja nie zależy od jednej osoby ani od flyilo. Warto też przekazać dokumentację i dostępy do serwera.


### P23. Czy lepiej kupić gotowy system dla mojej branży?

Dla biur nieruchomości, gabinetów czy szkół istnieją gotowe systemy branżowe. Kupować gotowca, gdy pokrywa większość procesu; budować na zamówienie, gdy trzeba połączyć kilka narzędzi, zautomatyzować własny proces lub generator ofert. Flyilo powinno powiedzieć klientowi, jeśli gotowiec wystarczy.

### P24. Ile czasu zajmie mi samemu zaangażowanie w projekt?

Ogólnie: rozmowa o procesie, dostarczenie przykładów (oferty, umowy, arkusze), testy i uwagi. Ile godzin dla klienta: do ustalenia w rozmowie.

### P25. Czy mogę zacząć od małego kroku?

Tak, ogólnie to najlepsza praktyka: jeden problem, jedno rozwiązanie, mierzalny efekt (patrz G15, PIE o barierze kompetencji). Który pakiet (10 / 20 / 30 tys. zł) odpowiada małemu krokowi: do ustalenia w rozmowie.

### P26. Czy muszę mieć wiedzę techniczną?

Nie. Rozwiązanie powinno być zrozumiałe bez wiedzy technicznej. PIE: prawie 28% MŚP nie wdrożyło AI z braku kompetencji, więc to naturalna bariera, a nie wyjątek.

### P27. Czy aplikacja zadziała na telefonie?

Zwykle tak (aplikacja webowa działająca w przeglądarce telefonu); aplikacja natywna to większy koszt. Co jest w pakietach: do ustalenia w rozmowie.

### P28. Co z KSeF i fakturowaniem?

Jeśli aplikacja wystawia lub odczytuje faktury, trzeba sprawdzić zgodność z KSeF (obowiązek od 1 kwietnia 2026 dla większości firm; od 1 stycznia 2027 dla najmniejszych). Często lepiej połączyć się z istniejącym systemem fakturowania niż go zastępować. Zakres: do ustalenia w rozmowie. [Infor](https://ksiegowosc.infor.pl/wiadomosci/7577102,ksef-w-2026-roku-obowiazkowy-jakie-obowiazki-ksef-i-dla-kogo-w-2027.html).

---

# Pytania kwalifikacyjne

Propozycja 10 pytań do formularza. Pola wyboru, ostatnie pole otwarte. Logika: pytania 1-4 kwalifikują problem, 5-8 dopasowują pakiet i tempo, 9-10 ułatwiają rozmowę.

1. **W jakiej branży działa Państwa firma?** Biuro nieruchomości / budowlanka i wykończenia / gastronomia i catering / e-commerce / gabinet (medyczny, kosmetyczny) / szkoła językowa / księgowość / transport / usługi / inna (wpisz).
2. **Ile osób pracuje w firmie (z Panem/Panią)?** 1 / 2-5 / 6-15 / 16-50 / ponad 50.
3. **Co najbardziej przeszkadza w codziennej pracy?** (wybór jednego głównego) Zapytania bez szybkiej odpowiedzi / ręczne oferty i wyceny / dane klientów rozproszone / zapominamy o kontaktach z klientami / ręczne wpisywanie danych / klienci nie przychodzą na terminy / płatności po terminie / raporty i rozliczenia / RODO i dokumenty / inne (wpisz).
4. **Opisz ten problem w 1-2 zdaniach.** (pole otwarte).
5. **Ile godzin tygodniowo łącznie zajmuje to w firmie?** Poniżej 2 / 2-5 / 5-10 / 10-20 / ponad 20 / nie wiem.
6. **Z jakich narzędzi korzystacie dziś?** Excel lub Arkusze Google / system branżowy lub CRM (wpisz nazwę) / program do faktur (wpisz nazwę) / poczta i kalendarz Google lub Outlook / WhatsApp, Messenger / kartka i pamięć / inne (wpisz). Wielokrotny wybór.
7. **Jaki budżet jest dla Państwa komfortowy?** 10 tys. zł / 20 tys. zł / 30 tys. zł / nie wiem, chcę wycenę. (Odpowiada pakietom flyilo.)
8. **Na kiedy potrzebny jest efekt?** Jak najszybciej (do miesiąca) / 1-3 miesiące / bez pośpiechu / chcę najpierw porozmawiać.
9. **Kto podejmuje decyzję o zakupie?** Ja sam/sama / wspólnicy lub zarząd / ja, ale muszę uzgodnić z księgową lub partnerem / zbieram informacje dla kogoś.
10. **Czy dane, które miałaby obsługiwać aplikacja, zawierają dane osobowe lub wrażliwe?** Tak, dane klientów (imię, telefon, mail) / tak, w tym dane szczególne (np. zdrowotne) / nie / nie wiem. (Pomaga ocenić RODO.)
11. **Jak się z Państwem skontaktować?** Imię, telefon lub e-mail, preferowana pora, zgoda na kontakt (osobna, zgodna z RODO).

Uwaga: pytanie 7 zakłada tylko znane pakiety (10 / 20 / 30 tys. zł); nie dopisywać innych kwot bez ustaleń z flyilo.

---

# Źródła

Wszystkie linki sprawdzone w trakcie researchu 7.12.2026 (przez WebFetch). Uwagi o charakterze źródła w nawiasach.

## Badania i raporty

- Salesforce - State of Sales / sales research (28% czasu na sprzedaż): https://www.salesforce.com/news/stories/sales-research-2023/
- Salesforce - sales AI statistics 2024 (70% czasu niesprzedażowego; 83% vs 66%): https://salesforce.com/news/stories/sales-ai-statistics-2024
- McKinsey Global Institute - economic potential of generative AI (60-70%, 30-45%, jedna piąta czasu na szukanie informacji): https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier
- NBER - Generative AI at Work, Brynjolfsson, Li, Raymond (14% i 34%): https://www.nber.org/papers/w31161
- Asana - Anatomy of Work Index (60% pracy o pracy, ClassPass; źródło sprzedawcy): https://asana.com/resources/why-work-about-work-is-bad
- Panko - spreadsheet errors: https://arxiv.org/pdf/0802.3457.pdf
- Baymard Institute - cart abandonment rate: https://baymard.com/lists/cart-abandonment-rate
- PIE - AI w firmach, wrzesień 2025: https://pie.net.pl/wp-content/uploads/2025/09/2025-09-22_Z-AI-korzysta-mniej-niz-co-szosta-firma-w-Polsce-a-pozostale-nie-planuja-jej-wdrazac-1.pdf
- XYZ/PAP - raport PIE o MŚP i AI (7% MŚP, 28% brak kompetencji): https://xyz.pl/dzieje-sie/polskie-msp-na-europejskim-szarym-koncu-co-trzecia-firma-nie-wdrozyla-ai-przez-brak-kompetencji-3312
- PARP - oprogramowanie CRM, dane klientów, zgody (2,3% i 8,7%, art. 28, kary): https://www.parp.gov.pl/component/content/article/89583:oprogramowanie-crm-jak-prawidlowo-zarzadzac-danymi-klientow-i-zgodami-marketingowymi
- BIK przez bank.pl - opóźnione płatności (87%, 53,3%, 29%): https://bank.pl/?p=553376
- Dun & Bradstreet Polska - raport należności II kw. 2025: https://www.dnb.com/pl-pl/blog/dane/raport-naleznosci-q2-2025.html
- Med Sci Monit 2026 - badanie no-show w Polsce (14%, 42,3%, 27,5%): https://medscimonit.com/abstract/full/idArt/951944
- XYZ - no-show pod lupą (NFZ 1,3 mln, Medicover; materiał kampanii): https://xyz.pl/no-show-pod-lupa-branza-medyczna-zacheca-pacjentow-do-odwolywania-wizyt-z-wyprzedzeniem/

## Nieruchomości

- NAR - Realtors adopt technology (AI, listing descriptions, czas): https://www.nar.realtor/newsroom/realtors-adopt-technology-to-save-time-and-improve-the-client-experience-nar-report-finds
- NAR - tech agents rely on most in 2026 (CRM 46%, e-podpis 79%): https://www.nar.realtor/news/real-estate-news/technology/the-tech-real-estate-agents-rely-on-most-in-2026
- Otodom - Concierge, AI i eksperci: https://media.otodom.pl/czy-ai-zastapi-doradcow-nieruchomosci-otodom-udowadnia-ze-jeszcze-dlugo-nie
- Legiscope - RODO w biurze nieruchomości (blog firmy doradczej): https://www.legiscope.com/blog/rodo-biuro-nieruchomosci.html

## Czas reakcji i obsługa

- Workato - lead response time study, 114 firm (źródło sprzedawcy): https://www.workato.com/the-connector/lead-response-time-study/
- HubSpot - average lead response time: https://blog.hubspot.com/sales/average-lead-response-time-sales-data
- CallRail - missed calls (źródło sprzedawcy): https://www.callrail.com/blog/missed-calls-costing-your-business

## Pozostałe branże i procesy

- Resolvepay - cost per invoice (cytuje IOFM, Levvel, APQC; źródło sprzedawcy, USA): https://resolvepay.com/blog/13-statistics-that-quantify-cost-per-invoice-in-manual-vs-automated-flows
- Infor - KSeF, terminy: https://ksiegowosc.infor.pl/wiadomosci/7577102,ksef-w-2026-roku-obowiazkowy-jakie-obowiazki-ksef-i-dla-kogo-w-2027.html
- Bezprawnik - rezerwacje w restauracjach (Elavon, POSbistro): https://bezprawnik.pl/restauracje-traca-nawet-57-tys-zlotych-miesiecznie-przez-nieodwolane-rezerwacje/
- Trans.info - e-CMR (SIRA Consulting): https://trans.info/pl/ecmr-taniej-i-szybciej-291058
- Trans.info - czas przewoźnika (sponsorowany przez EleFleet): https://trans.info/pl/trzy-samochody-dziesiatki-dokumentow-gdzie-naprawde-ucieka-czas-przewoznika-454259
- DEV.to - case study firmy architektury wnętrz (HimiTek, źródło sprzedawcy): https://dev.to/hieuluong/case-study-how-an-interior-architecture-firm-saved-72-hours-per-month-with-an-ai-agent-for-tender-170p
- Spider's Web - narzędzia w firmie (sponsorowany przez Bitrix24): https://spidersweb.pl/2026/05/ile-systemow-ma-twoja-firma.html
- PAP / Firmao - kontakty w arkuszach (źródło sprzedawcy): https://www.pap.pl/mediaroom/firma-rosnie-kontakty-z-klientami-tona-w-arkuszach-kiedy-przychodzi-czas-na-system-crm

## Czego nie udało się potwierdzić

- Polskiego badania o odsetku nieobsłużonych zapytań z portali nieruchomości i czasie reakcji agentów (Otodom/ASM): nie znalazłem; czat nie powinien podawać takiej liczby.
- Badań czasu na wieloportalowe wystawianie ofert, przygotowanie umów i raporty dla właścicieli: brak, wszystko oznaczone jako szacunek.
- Często powtarzanych liczb typu "80% czasu agenta to administracja" (post na BiggerPockets od dostawcy wirtualnych asystentów, bez źródła) i "62% połączeń do małych firm nieodebranych" (blogi sprzedawców, bez źródła pierwotnego): nie używać.
- Realnych, sprawdzalnych case studies polskich MŚP z wdrożeniami aplikacji na zamówienie z liczbami: nie znalazłem; nie wymyślać.
