# Wygląd portali 2-8

Decyzja właściciela 30.12.2026: rankingbiurnieruchomosci.pl zostaje bez zmian, a każdy z pozostałych portali ma inną grafikę,
styl i układ, nie tylko kolory.

Pierwszą wersję (rysunki, neon, tablice rejestracyjne) właściciel odrzucił 31.12.2026: „Zrob to profesjonalnie a nie jakas
wiocha”. Dlatego: spokojne kolory, prawdziwe zdjęcia, cienkie linie, miękkie cienie. Bez rysunków, bez udawanych przedmiotów,
bez małych napisów nad nagłówkami.

| Portal | Styl | Krój | Układ strony głównej |
|---|---|---|---|
| rachunkowe | Granat: biel, granat, pomarańcz | Sora, DM Sans | szeroki nagłówek, zdjęcie biura z liczbami, ranking jako tabela |
| oze | Konkret: krem, ciemna zieleń, żółty | Newsreader, Onest | panel i zdjęcie obok siebie, szeryfowe nagłówki, duża karta 1. miejsca i lista |
| remonty | Mozaika: krem, brąz, terakota | Bricolage Grotesque, Manrope | pływający ciemny pasek menu, trzy zdjęcia, firmy jako kafle ze zdjęciem |
| budowlane | Plakat: czerń, biel, czerwień | Inter Tight | zdjęcie budowy na całą szerokość, wyszukiwarka na jego krawędzi, wiersze |
| warsztaty | Noc: ciemna strona, bursztyn | Red Hat Display, Instrument Sans | zdjęcie wtapiające się w tło, podium z trzech kart |
| przeprowadzki | Metropolia: biel, kobalt | Outfit, Plus Jakarta Sans | wszystko na osi, logo na środku, najpierw kroki, potem firmy |
| weterynarze | Morela: krem, morela, granat | Gabarito, Figtree | zdjęcie z kartą pierwszej lecznicy, zaokrąglone karty |

## Gdzie co jest (apps/web)

- `components/portale/<portal>.tsx`: układ strony głównej, wybierany w `app/page.tsx` przez `PORTAL_HOMES`. Teksty, formularz
  i listy są wspólne w `components/portale/wspolne.tsx`. Portal bez wpisu dostaje układ biur nieruchomości.
- `app/portale/wspolne.css`: wyzerowanie wyglądu nieruchomości i kolory ze zmiennych. `app/portale/<portal>.css`: zmienne,
  nagłówek, strona główna, strona miasta (`cv-*`) i profil (`profile-*`) danego portalu.
- `components/portale/Region.tsx`: nazwane obszary strony miasta; w portalu nieruchomości nie dodaje niczego do HTML.
- `components/portale/Photo.tsx`: zdjęcie z `public/foto/<portal>-<numer>-<640|1080|1800>.webp`; ikony: `Icon.tsx` (Lucide, ISC).
- Firma bez zdjęcia ma profil bez pustej ramki (`:has(.cover-pattern)` w `wspolne.css`).
- `app/layout.tsx`: arkusz i kroje ładują się według `PORTAL` z chwili budowania, więc portal musi być zbudowany ze swoją
  wartością `PORTAL`.
- `brand/marks.json`: kolory znaku; po zmianie `node scripts/render-portal-icons.mjs`.

## Kontrola po zmianie

1. HTML i zrzuty portalu nieruchomości takie same jak przed zmianą (`app/globals.css` to jego wygląd).
2. Szerokości 390, 768 i 1280 px bez przewijania w bok, kontrast tekstu co najmniej 4,5:1.
3. `node scripts/check-portal-html.mjs <adres> <slug>` i `npx vitest run`.

## Zdjęcia

Darmowe licencje Unsplash i Pexels (użytek komercyjny, bez obowiązku podpisu). Identyfikatory zdjęć:

- rachunkowe-1: Unsplash 1497366811353-6870744d04b2
- oze-1: Unsplash 1624397640148-949b1732bb0a
- oze-2: Unsplash 1613665813446-82a78c468a1d
- remonty-1: Unsplash 1600210492486-724fe5c67fb0
- remonty-2: Unsplash 1589939705384-5185137a7f0f
- remonty-3: Unsplash 1552321554-5fefe8c9ef14
- budowlane-1: Unsplash 1504307651254-35680f356dfd
- budowlane-2: Unsplash 1503387762-592deb58ef4e
- warsztaty-1: Unsplash 1517524206127-48bbd363f3d7
- warsztaty-2: Unsplash 1619642751034-765dfdf7c58e
- przeprowadzki-1: Pexels 7489129
- przeprowadzki-2: Pexels 4246120
- weterynarze-1: Unsplash 1628009368231-7bb7cfcb0def
- weterynarze-2: Unsplash 1548199973-03cce0bbc87b
