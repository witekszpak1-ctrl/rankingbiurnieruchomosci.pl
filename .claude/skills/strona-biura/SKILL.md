---
name: strona-biura
description: Robienie i poprawianie stron dla biur (flyilo, apps/strony) - dema dla firm i generator. Zasady wyglądu, unikalność z modułów i OBOWIĄZKOWA samokontrola na koniec (3 szerokości, menu, linki, podstrony, formularze, PageSpeed telefon 90+) zanim pokażesz Witkowi. Użyj przy każdej zmianie wyglądu strony biura.
---

# Strona biura - jak robimy i jak sprawdzamy

Wzór: jak w katalogu (`standard-portalu`) - strona trafia do Witka albo do biura dopiero kompletna, po bramce kontroli.
Plan i decyzje: Claude Doc "flyilo - plan stron dla biur nieruchomości" (link w pamięci projektu).


**Nazewnictwo (Witek 9.12): to są DEMA dla firm, nie "makiety".** Adresy https://flyilo.com/demo/<firma>.html (stare /makiety/ przekierowują), pliki w public/demo, źródła w scripts/demo-<firma>/. Słowa "makieta" nie używamy ani na stronie, ani w rozmowie z Witkiem.

## 1. Zasady (decyzje Witka 7.12.2026)

- Każda strona unikalna: składana z modułów (kilka wersji każdej sekcji) dobranych z analizy biura - charakter
  (premium, rodzinne, wynajem, inwestycje), marka (kolory z logo, ich zdjęcia, oferty, dzielnice), teksty AI z ich treści.
- Pełnowartościowa strona: profesjonalne cienie, umiarkowane animacje, działające formularze.
- Formularz kontaktu w pierwszym ekranie (obok tekstu na komputerze, pod tekstem na telefonie).
- Menu działa na telefonie (przycisk otwiera panel), pasek "Zadzwoń / WhatsApp / Oferty" na dole telefonu.
- Stopka z linkami do podstron. Każda podstrona istnieje i działa (oferty, sprzedaj, o nas, kontakt, polityka).
- Szybka: PageSpeed na telefonie min. 90. Zdjęcia WebP/AVIF w rozmiarze ekranu (srcset), poza pierwszym ekranem
  `loading="lazy"`, fonty bez blokowania, tekst pierwszego ekranu bez ukrywania (opacity 0 opóźnia LCP).
- Odpowiedź na główną frazę na górze strony (pod AI i Google, jak ramka "W skrócie" we wpisach rankingu - `docs/blog.md`):
  pierwsze zdanie pod nagłówkiem każdej strony i podstrony to bezpośrednia odpowiedź z frazą, np. "X to biuro
  nieruchomości w <mieście>, które...", na podstronie ofert "Mieszkania i domy na sprzedaż w <mieście>...",
  na kontakcie pełny adres, telefon i godziny. Fraza też w `<title>` i opisie. Nie chowaj tego niżej niż pierwszy ekran.
- Witek 8.12: menu w kolorze tła logo (logo na czarnym = czarne menu), kolory z logo z mocnym kontrastem
  (lib/logo-kolory.ts), przyciski różne w różnych miejscach (cienie, ikony: sbtn-3d, sbtn-chip, sbtn-line, sbtn-link).
- Witek 8.12: w nagłówku OSTRE zdjęcie nieruchomości (ich z ofert albo wygenerowane), sprawdzaj NA TELEFONIE
  (zrzut w deviceScaleFactor 2-3) - zdjęcie nie może się rozciągać na cały wysoki nagłówek z formularzem.
- Witek 8.12: poradnik ZAWSZE ze zdjęciami (okładki z ich zdjęć, lib/knowledge.ts postPhoto), nigdy same gradienty.
- Nie używaj klasy `in` do niczego poza animacją wejścia (`.rv.in`) - kolizja klas rozjechała formularze w 1. makiecie.

## 2. Makieta

- Źródło: `apps/strony/scripts/demo-biuro/szablon.html`, budowanie: `python3 scripts/demo-biuro/build.py`
  (z `apps/strony`) -> `public/demo/biuro*.html`. Nagłówek, style, stopka i skrypt są wspólne dla podstron.
- Adres: https://flyilo.com/demo/biuro.html (wdrożenie = scalenie PR na main, ok. 5 min).

## 3. Samokontrola - OBOWIĄZKOWA przed pokazaniem

1. Lokalnie: `cd apps/strony/public && python3 -m http.server 8765 &`, potem
   `ZDJECIA_ZASTEPCZE=1 node scripts/kontrola-strony.mjs http://localhost:8765/demo/biuro.html /tmp/kontrola`
   (z `apps/strony`). Sprawdza: szerokości 375 / 768 / 1366, nic nie wystaje, etykiety w polach, błędy JS, wszystkie
   linki i kotwice z menu i stopki, menu na telefonie, formularze (pusty = błąd, wypełniony = potwierdzenie).
   Kod wyjścia musi być 0.
2. Obejrzyj zrzuty z `/tmp/kontrola` (co najmniej strona główna telefon i komputer, menu, jedna podstrona).
   Automat nie widzi brzydoty: nakładające się elementy, puste miejsca, za mały kontrast.
3. Po wdrożeniu: ta sama kontrola na https://flyilo.com/demo/biuro.html (bez ZDJECIA_ZASTEPCZE, jeśli sieć
   przepuszcza zdjęcia; w chmurze nie przepuszcza - wtedy zdjęcia sprawdź w przeglądarce na Macu).
4. PageSpeed telefon: `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=<adres>&strategy=mobile`
   (z przeglądarki na Macu albo przez serwer z kluczem). Wynik min. 90, inaczej popraw i zmierz jeszcze raz.
5. Dopiero potem link do Witka, z wynikami: kontrola OK, PageSpeed telefon X.

## 4. Wzory wyglądu (Witek 7.12, po 3 odrzuconych wersjach)

- Układ, typografia i szybkość jak rankingbiurnieruchomosci.pl: jasny papier #f2f1ed, czarny tekst, Archivo 800 w tytułach,
  ramka "W skrócie" (żółta) z odpowiedzią na frazę pod H1, ciemne sekcje, fonty z własnego serwera (bez Google Fonts).
- Boksy, cienie, pola i przyciski jak witekwtajlandii.pl: białe boksy r=22px z warstwowym ciepłym cieniem i cienką
  obwódką, pola z cieniem wewnętrznym r=14px, przyciski-pigułki z wewnętrznym światłem.
- Bez etykiet nad nagłówkami (eyebrow), bez siatek identycznych kart z ikoną, bez wiersza "duża liczba + podpis".
- Źródło dema Lumen: `scripts/demo-biuro/build.py` + `style.css` + `app.js`; strony ofert generowane z danych.

## 5. Unikalność w generatorze (lib/styl-strony.ts, decyzja Witka 7.12.2026)

- Każda strona dostaje zestaw cech (`theme.design`): para fontów (8), kształt, cienie, tło, układ nagłówka (split, centered, foto, redakcja), nagłówki sekcji, kolejność sekcji, wariant usług.
- Dobór: charakter biura od AI (`theme.character`: premium, rodzinne, nowoczesne, inwestycje), jasność koloru marki (ciemne tło tylko przy ciemnej marce), zdjęcie firmy (układ foto tylko gdy jest), stałe ziarno z domeny.
- W jednym mieście nie powtarzamy podpisu fonty/nagłówek/tło/kształt (`designSignature`).
- Kolory, logo i zdjęcia zawsze od klienta. Nie wracamy do jednego wyglądu dla wszystkich (np. stylu rankingu).

## 6. Poziom zaakceptowany przez Witka (8.12.2026, "Fajne") - TEN STYL ROBIMY

Wzór: https://flyilo.com/demo/alfa.html (`scripts/demo-alfa/`), druga firma w tym poziomie: `scripts/demo-realnet/`.
Wzory zewnętrzne (flyilo.com, witekwtajlandii.pl) to tylko POZIOM jakości - nie kopiujemy układu, fontów ani kart
("zerżnąłeś" = porażka). Każda firma: własna para fontów, własny układ nagłówka, kolory z JEJ logo.

- Kolory: tylko z logo firmy + max 1 akcent. Zero tęczy kart w 6 kolorach ("za dużo kolorów").
- Menu w kolorze tła logo co do piksela (logo jpg na czarnym = menu #000, logo na białym = białe menu).
- Obwódki delikatne: 1px rgba(ink,.08), nigdy 2px czarne. Boksy z miękkim, warstwowym cieniem
  (`--sh1` spoczynek, `--sh2` po najechaniu), hover unosi boks (translateY -4..6px). Twarde cienie offsetowe = "toporne".
- Przyciski z kółkiem/kostką ikony, kolorowy cień w kolorze marki; pola formularza r=14px, focus = obwódka w kolorze marki + poświata.
- Duże ostre zdjęcie w nagłówku (GPT z tematów w app/api/stan/route.ts, etykieta "zdjęcie poglądowe"), oferty z ich PRAWDZIWYMI zdjęciami i cenami.
- Formularz w pierwszym ekranie, dolny pasek 2 przycisków na telefonie, oferty na telefonie jako karuzela (nie 12 kart pod sobą).
- Siatki: zawsze `grid-template-columns:minmax(0,1fr)` na telefonie (obrazek z width=1536 rozpycha kolumnę auto).
- Bez CSS scroll-behavior:smooth (psuje zrzuty) - przewijanie kotwic w JS.
- Kontrola: zrzut z produkcji `scripts/flyilo-zrzuty.sh "https://flyilo.com/demo/<plik>.html"` (telefon i komputer) przed pokazaniem.

## 7. Biblioteka stylów i plan 10 stron (Witek 8.12.2026)

Plan Witka: razem robimy kolejne 10 stron biur, każda w INNYM stylu, dopracowujemy po kolei. Każda jego poprawka trafia tutaj (styl, układ, elementy), żeby następne strony były lepsze od razu. Nie każda strona ma wszystkie sekcje - zestaw elementów wynika z tego, co firma ma na swojej stronie (brak ofert = brak sekcji ofert, brak zespołu = brak kart zespołu itd.).

Style (każdy = osobny katalog scripts/demo-<firma>/ z szablon.html + build.py, do żonglowania między firmami):
1. **Plakat / grotesk** - Alfa (scripts/demo-alfa). Bricolage Grotesque + Manrope, mocny kolor marki na czerni, wiersze usług ze strzałką, oś kroków. Dla biur z mocnym, ciemnym logo.
2. **Nowoczesne pigułki** - REALNET (scripts/demo-realnet). Sora + DM Sans, białe menu z logo, zakładki filtrów ofert, karuzela na telefonie. Dla biur z dużą liczbą ofert.
3. **Elegancki szeryf** - Konkret (scripts/demo-konkret), inspiracja harmonylife (Witek kazał, łącznie z fontami). Playfair Display (kursywa w kolorze marki w nagłówkach) + Inter, kremowe tło, napisy nad nagłówkiem z rozstrzeloną kapitalikami i kreską, zaokrąglone karty r=28 z ikoną w kółku i dużą liczbą szeryfową, chipy-pigułki, karta liczby na zdjęciu, ciemny pasek na dole z przyciskiem i X, lista "Praktycznie". Dla biur premium/rodzinnych.
3a. **Konkret w barwach firmy** - ADMA Będzin (scripts/demo-adma, Witek 9.12: "weź kolejne biuro, podmień kolorystykę, idź w Konkret"). Ten sam układ, kolory z logo (żółte światło latarni #f2d23c na przyciskach z ciemnym tekstem, ciemny brąz #231a12, akcent tekstu #a87a00 dla kontrastu), sekcje dobrane do treści firmy (zamiast zespołu: licencja, wyłączność, umowy; FAQ z ich strony o dokumentach). Kopiuj katalog makiety, podmień zmienne kolorów i treści, dane ofert konwertuj do formatu oferty-pelne.
Następne style wymyślaj nowe (np. redakcyjny magazyn, skandynawski minimal, ciemny luksus, miejski brutalizm), nie powtarzaj układu z 1-3. Inspiracja od Witka = jakość i charakter; fonty bierz z inspiracji tylko gdy Witek każe.

Animacje (Witek: "lekkie, bez przesady"):
- hero: linie nagłówka wjeżdżają od dołu (.ln>span, ok. 0.9 s, opóźnienia 0.1 s), reszta fade;
- sekcje: .rv przesunięcie max 14-22 px + opacity, nagłówki dodatkowo blur 3px -> 0; nigdy większe przesunięcie (nachodzi na tekst pod spodem przed końcem animacji);
- Witek 9.12 o Konkret: po najechaniu boks ma się lekko WCISKAĆ (translateY 2px, scale .99, cień wewnętrzny inset), nie tylko unosić; ciemne tła (pasek, box kontaktu, stopka) z gradientem (radialny kolor marki w rogu + ciepły ciemny), nie płaski kolor. Kolejne style mogą wariantować ten sam styl: inne kolory i gradienty.
- prefers-reduced-motion wyłącza wszystko; hover i dotyk (:active w @media(hover:none)) delikatnie podnoszą boksy.

Brief do nowej strony (ulepszony prompt): 1) zbierz z ich strony logo (kolor tła i marki), oferty z prawdziwymi zdjęciami, zespół, usługi, kontakt, region; 2) wybierz styl spoza ostatnio użytych; 3) sekcje tylko te, na które firma ma treść; 4) GPT tylko hero i 1-2 zdjęcia klimatu (tematy w app/api/stan/route.ts), z etykietą "zdjęcie poglądowe"; 5) samokontrola z sekcji 3 i zrzuty z produkcji przed pokazaniem.

## 8. Zero linków zewnętrznych, każda strona ma podstrony ofert (Witek 9.12.2026)

- ŻADNYCH linków do innych stron (strona biura, portale, Google Maps). Wszystko jest wewnątrz naszej strony. Wyjątki: tel:, mailto:. Adres = zwykły tekst. Zdjęcia mogą się ładować z ich serwera (referrerpolicy="no-referrer"), ale klik nigdy nie wyprowadza na zewnątrz.
- KAŻDY projekt ma: listę ofert (/oferty, filtr Sprzedaż/Wynajem) i podstronę każdej oferty: ścieżka, nagłówek, galeria z powiększeniem (strzałki, przesunięcie palcem, Esc), kafelki metraż/pokoje/działka/rok, pełny opis z ich strony (nagłówki, listy), tabela szczegółów, przyklejony boks z ceną, symbolem i formularzem "Umów oglądanie" (wiadomość z symbolem oferty), telefon agenta, "Podobne oferty".
- Dane ofert: pobierz strony ofert przez flyilo-zrzuty.sh (zapisuje .html), wyciągnij opis, szczegóły, cenę i wszystkie zdjęcia do oferty-pelne.json w katalogu dema. Cena "1 zł" = "Cena na zapytanie". Tytuły krótkie, ludzkie (z pierwszego zdania opisu), nie wielkimi literami.
- Wzór: scripts/demo-konkret/build.py (sekcja "Podstrony") - build kończy się asercją, że nie ma linków zewnętrznych. Kopiuj ten mechanizm do każdej nowej makiety.

## 9. Nagłówek ze szkłem - zaakceptowany (Witek 9.12.2026, PR 121)

Sam tekst na zdjęciu = "słabe". Nagłówek robimy jak na witekwtajlandii:
- nagłówek jako zaokrąglona karta (margines 10-22 px, dolne rogi 34-44 px, duży miękki cień), gradient na zdjęciu ciemniejszy na dole;
- pod krótkim leadem (max 2 zdania) pigułki-etykiety na rozmytym tle (backdrop-filter blur 12px, obwódka rgb(255 255 255/.38), wersaliki z rozstrzeleniem), pierwsza w kolorze akcentu;
- szklany boks z 2 liczbami o firmie (np. "od 2009", "8 ofert"), dzielony pionową kreską, liczby fontem nagłówków, kursywa w akcencie - liczby tylko prawdziwe;
- dwa przyciski-pigułki: główny (kolor marki) i szklany ciemny "Zobacz oferty"; na telefonie obok siebie (2 kolumny);
- formularz w nagłówku na półprzezroczystym kremowym tle z blur.
Wzór: scripts/demo-konkret i scripts/demo-adma (blok CSS "Witek 9.12: nagłówek jak witekwtajlandii").

## 10. Styl 4 "Szukaj i działaj" (9.12.2026, czeka na ocenę Witka)

Witek: "zrób nowy styl na bazie Konkret, zmień coś wg dobrych praktyk UI/UX". Pierwsza firma: REALNET Busko-Zdrój, https://flyilo.com/demo/realnet.html (scripts/demo-realnet4: parse.py robi oferty-pelne.json z pobranych stron ofert, build.py buduje główną, listę i 40 podstron; stary styl 2 REALNET został w historii git, PR 113).
Wygląd: Fraunces (szeryf, kursywa w akcencie) + Inter, jasne ciepłe tło, białe karty z miękkim cieniem, szklany nagłówek z sekcji 9, akcent z logo.
Zmiany UX względem Konkret (każda do ponownego użycia):
- wyszukiwarka w nagłówku zamiast samych przycisków: Kupno/Wynajem (przełącznik), rodzaj, cena do, przycisk z liczbą pasujących ofert na żywo ("Pokaż 12 ofert"), prowadzi do listy z parametrami ?tr=&typ=&max=;
- kafle rodzajów z liczbą ofert (Domy 16, Działki 19...) - jeden klik do przefiltrowanej listy;
- karta oferty: cena NA POCZĄTKU (największa), krótki tytuł "rodzaj, miejsce" bez powtarzania liczb, fakty z ikonami (metraż, działka, pokoje, miejscowość);
- lista: przyklejone filtry-chipy z liczbami, sortowanie (najnowsze/najtańsze/najdroższe), licznik wyników, adres zapamiętuje filtry, pusty stan z przyciskiem "Pokaż wszystkie";
- podstrona oferty: cena i "Umów oglądanie" od razu pod tytułem na telefonie, potem galeria, 4 kafle liczb, opis, szczegóły w grupach (podstawowe / szczegółowe / w pobliżu);
- pasek akcji na telefonie (Zadzwoń + akcja strony), chowa się przy przewijaniu w dół, wraca w górę;
- sekcja "Sprzedaj" z listą korzyści i krótkim formularzem (rodzaj nieruchomości + imię + telefon), osobny boks "Szukasz czegoś, czego nie ma na liście?";
- dostępność: :focus-visible, etykiety pól, aria-pressed na przełącznikach, aria-live przy liczniku, prefers-reduced-motion.

## 11. Zakładka "Zamów tę stronę" na KAŻDYM demie (Witek 9.12.2026, stały element)

Każda strona i podstrona dema ma boczną zakładkę "Zamów tę stronę" (jak OrderPanel na stronach z generatora): wysuwany panel z pakietami i cenami (z lib/landing.ts), listą funkcji i formularzem Kupuję stronę / Mam pytanie / Chcę poprawki / Nie jestem zainteresowany (telefon albo e-mail).
- Kod: scripts/demo-wspolne/zamow.py - dokleja blok do wszystkich public/demo/**/*.html (idempotentnie, między znacznikami). Każdy build.py dema woła go na końcu. NOWE demo = dopisz firmę do słownika FIRMY (klucz = nazwa pliku/katalogu, slug strony w bazie, nazwa).
- Formularz: /api/demo-zamowienie (publiczny, limit 6/10 min, powrót tylko na /demo, ?zamowienie=ok#zamow otwiera panel z potwierdzeniem). Zapis w zamówieniach strony (gdy slug jest w bazie) + mail do operatorów.
- Link a href="#zamow" w treści dema też otwiera panel.
- W panelu zaraz pod wstępem karta z logo flyilo i linkiem do naszych przykładów (/#przyklady, nasza domena, więc to nie jest link zewnętrzny) - Witek 9.12. To samo w generatorze (OrderPanel, klasa od-ex).
- Belka flyilo PRZYKLEJONA do dołu ekranu i cienka (Witek 9.12: pod stopką nikt jej nie widział): gradient granat-fiolet, białe logo, "Ta strona może być Twoja", dwie ceny (Jednorazowo 1 999 zł, Abonament 249 zł/mies. - otwierają panel z zaznaczonym wariantem), "Napisz do nas", "Zobacz portfolio" (nowa karta). Telefon: 2 rzędy (ok. 86 px), komputer 1 rząd (ok. 69 px). Skrypt dodaje odstęp na dole strony i przesuwa w górę inne przyklejone do dołu elementy (pasek kontaktu, czat). Dema: zamow.py, generator: components/order/FlyiloBelka.tsx + FlyiloBelkaSkrypt.tsx (tylko dopóki strona nie jest kupiona).
- Belka i panel są też dla gościa bez logowania na stronach /s/ w podglądzie (firma z linku w mailu): panel w wariancie guest, formularz do /api/demo-zamowienie, bez płatności i historii.
- CENNIK w panelu (Witek 9.12): na razie tylko jeden pakiet - 1 999 zł jednorazowo albo 249 zł brutto / mies. (lib/landing.ts PLANS[0].monthly = 249). Drugiego pakietu w panelu nie pokazujemy. Kwoty WYRÓŻNIONE (Witek): dwa duże boksy obok siebie "Jednorazowo 1 999 zł" i "Abonament 249 zł", pod spodem "brutto", zaraz pod wstępem panelu Boksy to wybór wariantu (radio) w formularzu wiadomości. NA RAZIE BEZ PŁATNOŚCI w panelu (Witek 9.12): tylko wybór Jednorazowo/Abonament, rodzaj wiadomości, pola i "Wyślij" - wariant trafia do treści zamówienia.
- Linki "Zobacz nasze strony" i "Zobacz nasze portfolio" otwierają się w nowej karcie (target=_blank).

## 12. Generator (/s/<slug>) = styl dem. ZAKAZ starego stylu (Witek 9.12.2026)

- Witek o stronach B&S i Tekton: "masakra, toporne", "tego miałeś już nie używać", "ten styl w ogóle usuń". Stary wygląd generatora (kwadraty w kolorze marki z ikonką domku, ciemne pigułki na zdjęciach ofert, wielkie tytuły ofert z kodami, warianty data-look / data-design / uklad) jest USUNIĘTY z kodu (app/site.css zostawił tylko baner cookies). Nie przywracać, nie dodawać podobnych elementów.
- Strony z generatora składa styl dema ADMA/Konkret ze szklanym nagłówkiem: components/site/SiteFrame.tsx (menu w kolorze tła logo, menu na cały ekran na telefonie, stopka z gradientem, dolny pasek na telefonie), components/site/Blocks.tsx (bloki), app/szablon.css (CSS z scripts/demo-adma/szablon.html, klasy z-*), kolory z logo: lib/szablon.ts szVars. Strona składa się na bieżąco z danych, więc zmiana wyglądu obejmuje od razu wszystkie strony /s/.
- Ikony usług: małe, w jasnym kółku przy pigułce usługi, nigdy duże pełne kwadraty. Pigułki na zdjęciach ofert: jasne (białe 95%), tekst w kolorze marki.
- Tytuły ofert zawsze przez cleanOfferTitle (lib/szablon.ts): bez kodów "[TC541399]" i nazwy firmy na końcu, na karcie max 2 linie, 22 px.
- Wyróżnienia (kursywa w nagłówkach): akcent z logo tylko gdy jest wyraźny na jasnym tle, inaczej kolor marki. Żadnych brudnych, przyciemnionych odcieni.
- KONTRAST WSZĘDZIE (Witek 9.12, "pamiętaj, wszędzie kontrast"): przycisk nigdy w kolorze tła, na którym stoi (Zadzwoń w kolorze menu = błąd). szVars liczy dwie wersje: --cta na jasnym tle i --cta-dk na ciemnym (menu w kolorze logo, nagłówek na zdjęciu, dolny pasek, stopka), min. kontrast 3:1 do tła i do napisu. Każdy nowy element sprawdzaj tak samo.
- PALETA 60/30/10 (Witek 9.12, wzory: Navy Heather + Spearmint, Mallard Green + Pomodoro Red, Petrol + Ember Flare, Midnight Grape + Kiwi; "bure, sraczkowate" kolory = błąd): 60% jasne ciepłe tło (#f4f0e8), 30% głęboki kolor marki (nagłówki, ciemne sekcje, kółka ikon), 10% JEDEN żywy akcent PRZECIWNY do marki (przyciski na ciemnym/kolorowym tle, wyróżnione słowo, ikony, paski kart). Czerwone menu -> zielony przycisk, granat -> pomarańcz, zieleń -> czerwień, fiolet -> limonka. Kod: lib/paleta.ts (paleta), lib/szablon.ts. Żadnego mieszania koloru z czernią (wychodzą brązy) i żadnych gradientów brąz-pomarańcz. Menu = przyklejona pigułka, tło nadal = tło logo.
- Logo zawsze z naszego serwera (/api/logo/<slug>, kopia z ich strony); jeśli się nie wczyta, pokazujemy nazwę firmy tekstem - nigdy ikonki zepsutego obrazka.
- Nowy styl z biblioteki (Alfa, REALNET styl 4, Konkret) przenosimy do generatora tak samo: CSS z dema + bloki, bez mieszania ze starym.
