---
name: strona-biura
description: Robienie i poprawianie stron dla biur (flyilo, apps/strony) - makiety i generator. Zasady wyglądu, unikalność z modułów i OBOWIĄZKOWA samokontrola na koniec (3 szerokości, menu, linki, podstrony, formularze, PageSpeed telefon 90+) zanim pokażesz Witkowi. Użyj przy każdej zmianie wyglądu strony biura.
---

# Strona biura - jak robimy i jak sprawdzamy

Wzór: jak w katalogu (`standard-portalu`) - strona trafia do Witka albo do biura dopiero kompletna, po bramce kontroli.
Plan i decyzje: Claude Doc "flyilo - plan stron dla biur nieruchomości" (link w pamięci projektu).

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

- Źródło: `apps/strony/scripts/makieta-biuro/szablon.html`, budowanie: `python3 scripts/makieta-biuro/build.py`
  (z `apps/strony`) -> `public/makiety/biuro*.html`. Nagłówek, style, stopka i skrypt są wspólne dla podstron.
- Adres: https://flyilo.com/makiety/biuro.html (wdrożenie = scalenie PR na main, ok. 5 min).

## 3. Samokontrola - OBOWIĄZKOWA przed pokazaniem

1. Lokalnie: `cd apps/strony/public && python3 -m http.server 8765 &`, potem
   `ZDJECIA_ZASTEPCZE=1 node scripts/kontrola-strony.mjs http://localhost:8765/makiety/biuro.html /tmp/kontrola`
   (z `apps/strony`). Sprawdza: szerokości 375 / 768 / 1366, nic nie wystaje, etykiety w polach, błędy JS, wszystkie
   linki i kotwice z menu i stopki, menu na telefonie, formularze (pusty = błąd, wypełniony = potwierdzenie).
   Kod wyjścia musi być 0.
2. Obejrzyj zrzuty z `/tmp/kontrola` (co najmniej strona główna telefon i komputer, menu, jedna podstrona).
   Automat nie widzi brzydoty: nakładające się elementy, puste miejsca, za mały kontrast.
3. Po wdrożeniu: ta sama kontrola na https://flyilo.com/makiety/biuro.html (bez ZDJECIA_ZASTEPCZE, jeśli sieć
   przepuszcza zdjęcia; w chmurze nie przepuszcza - wtedy zdjęcia sprawdź w przeglądarce na Macu).
4. PageSpeed telefon: `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=<adres>&strategy=mobile`
   (z przeglądarki na Macu albo przez serwer z kluczem). Wynik min. 90, inaczej popraw i zmierz jeszcze raz.
5. Dopiero potem link do Witka, z wynikami: kontrola OK, PageSpeed telefon X.

## 4. Wzory wyglądu (Witek 7.12, po 3 odrzuconych makietach)

- Układ, typografia i szybkość jak rankingbiurnieruchomosci.pl: jasny papier #f2f1ed, czarny tekst, Archivo 800 w tytułach,
  ramka "W skrócie" (żółta) z odpowiedzią na frazę pod H1, ciemne sekcje, fonty z własnego serwera (bez Google Fonts).
- Boksy, cienie, pola i przyciski jak witekwtajlandii.pl: białe boksy r=22px z warstwowym ciepłym cieniem i cienką
  obwódką, pola z cieniem wewnętrznym r=14px, przyciski-pigułki z wewnętrznym światłem.
- Bez etykiet nad nagłówkami (eyebrow), bez siatek identycznych kart z ikoną, bez wiersza "duża liczba + podpis".
- Źródło makiety: `scripts/makieta-biuro/build.py` + `style.css` + `app.js`; strony ofert generowane z danych.

## 5. Unikalność w generatorze (lib/styl-strony.ts, decyzja Witka 7.12.2026)

- Każda strona dostaje zestaw cech (`theme.design`): para fontów (8), kształt, cienie, tło, układ nagłówka (split, centered, foto, redakcja), nagłówki sekcji, kolejność sekcji, wariant usług.
- Dobór: charakter biura od AI (`theme.character`: premium, rodzinne, nowoczesne, inwestycje), jasność koloru marki (ciemne tło tylko przy ciemnej marce), zdjęcie firmy (układ foto tylko gdy jest), stałe ziarno z domeny.
- W jednym mieście nie powtarzamy podpisu fonty/nagłówek/tło/kształt (`designSignature`).
- Kolory, logo i zdjęcia zawsze od klienta. Nie wracamy do jednego wyglądu dla wszystkich (np. stylu rankingu).

## 6. Poziom zaakceptowany przez Witka (8.12.2026, "Fajne") - TEN STYL ROBIMY

Wzór: https://flyilo.com/makiety/alfa.html (`scripts/makieta-alfa/`), druga firma w tym poziomie: `scripts/makieta-realnet/`.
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
- Kontrola: zrzut z produkcji `scripts/flyilo-zrzuty.sh "https://flyilo.com/makiety/<plik>.html"` (telefon i komputer) przed pokazaniem.
