# Wygląd portali 2-8

Decyzja właściciela 30.12.2026: rankingbiurnieruchomosci.pl zostaje bez zmian, a każdy z pozostałych portali ma inną grafikę,
styl i układ, nie tylko kolory.

| Portal | Styl | Krój | Po czym go poznać |
|---|---|---|---|
| rachunkowe | Granat: biel, granat, pomarańcz | Sora, DM Sans | nagłówek w dwóch rzędach, tabela rankingu w pierwszym ekranie, miasta jak indeks, prawa kolumna |
| oze | Neon: beton, limonka, czerń | Unbounded, Onest | słońce nad panelami, ranking jako paski o długości wyniku |
| remonty | Mozaika: zieleń, koral, róż | Bricolage Grotesque, Manrope | pływający nagłówek, kafle ze zdjęciami, miasta jak próbnik farb |
| budowlane | Plakat: biel, czerń, czerwień | Big Shoulders Display, Inter Tight | rysunek domu, wielkie numery, kroki jak kondygnacje, lewa kolumna |
| warsztaty | Noc: ciemna strona, bursztyn | Saira | wynik jako zegar, miasta jako tablice rejestracyjne |
| przeprowadzki | Metropolia: róż, czerń | Outfit, Plus Jakarta Sans | logo na środku, droga, etykiety przesyłek, lista jak trasa |
| weterynarze | Morela: krem, morela, granat | Gabarito, Figtree | miękkie kształty, zdjęcie pierwszej lecznicy, karty w trzech kolumnach |

## Gdzie co jest (apps/web)

- `components/portale/<portal>.tsx`: układ strony głównej, wybierany w `app/page.tsx` przez `PORTAL_HOMES`. Teksty, formularz
  i listy są wspólne w `components/portale/wspolne.tsx`. Portal bez wpisu dostaje układ biur nieruchomości.
- `app/portale/wspolne.css`: wyzerowanie wyglądu nieruchomości i kolory ze zmiennych. `app/portale/<portal>.css`: zmienne,
  nagłówek, strona główna, strona miasta (`cv-*`) i profil (`profile-*`) danego portalu.
- `components/portale/Region.tsx`: nazwane obszary strony miasta; w portalu nieruchomości nie dodaje niczego do HTML.
- `app/layout.tsx`: arkusz i kroje ładują się według `PORTAL` z chwili budowania, więc portal musi być zbudowany ze swoją
  wartością `PORTAL`.
- `brand/marks.json`: kolory znaku; po zmianie `node scripts/render-portal-icons.mjs`.

## Kontrola po zmianie

1. HTML i zrzuty portalu nieruchomości takie same jak przed zmianą (`app/globals.css` to jego wygląd).
2. Szerokości 390, 768 i 1280 px bez przewijania w bok, kontrast tekstu co najmniej 4,5:1.
3. `node scripts/check-portal-html.mjs <adres> <slug>` i `npx vitest run`.
