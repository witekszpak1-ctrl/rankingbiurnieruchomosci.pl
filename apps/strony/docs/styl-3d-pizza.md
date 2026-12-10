# Styl „3D pizza”

Decyzja Witka 10.12.2026: strona pizzerii ze scrollem zostaje nazwanym stylem, z którego robimy kolejne strony restauracji.

- **Demo:** https://flyilo.com/demo/pizzeria
- **Dla kogo:** pizzeria, restauracja, lodziarnia, piekarnia - wszędzie tam, gdzie produkt dobrze wygląda z góry na jednolitym tle.
- **Technika:** bez filmu. Zdjęcia wycięte z tła poruszają się warstwami przy przewijaniu. Jeden plik HTML, zwykły JavaScript, zero bibliotek. Koszt zdjęć: tyle, co wygenerowanie kilku obrazów.
- **Czym różni się od strony z filmem** (skill `10k-websites` w repo `witek-crm`): tam przewijanie odtwarza film wygenerowany przez AI, tu nie ma filmu. Strona jest lżejsza (około 1,8 MB ze zdjęciami), tańsza i działa tak samo na telefonie.

## Co jest na stronie (kolejność stała)

1. **Góra z historią** - pizza z góry obraca się, zmienia w kolejne pizze (płynne przenikanie), za nią przejeżdżają trzy wielkie napisy, składniki krążą wokół, piec się nagrzewa (licznik temperatury, żar, iskry).
2. **Czerwony przerywnik** z pytaniem.
3. **Karta** - każda pozycja ma małą pizzę, nazwę, skład i cenę.
4. **Manifest** na jasnym tle z unoszącymi się składnikami i tabelką liczb.
5. **Ciasto** - kula zjeżdża na blachę na tle wielkiej liczby.
6. **Sekwencja pozioma** - cztery kadry „od kuli do pizzy”.
7. **Kontakt** - dwa przyciski, godziny, adres.
8. **Zakończenie** - pizza z odsuwającym się kawałkiem i stopka.

Kroje pisma: Libre Bodoni (nagłówki), Anybody (wielkie napisy), JetBrains Mono (drobne opisy). Kolory są w `:root` szablonu.

## Pliki

| Co | Gdzie |
| --- | --- |
| Szablon stylu | `scripts/demo-wspolne/styl3d-pizza.html` |
| Budowanie strony z treści | `scripts/demo-wspolne/styl3d_pizza.py` |
| Wycinanie zdjęć | `scripts/demo-wspolne/wytnij_3d.py` |
| Treść dema pizzerii | `scripts/demo-pizzeria/tresc.json` |
| Budowanie dema pizzerii | `scripts/demo-pizzeria/build.py` |
| Gotowa strona (nie edytować ręcznie) | `public/demo/pizzeria.html` |
| Zdjęcia dema | `public/demo/pizzeria/` |

## Jak zmienić treść

1. Zmień tekst w `scripts/demo-pizzeria/tresc.json` (nazwa, nagłówki, karta z cenami, godziny, adres, przyciski).
2. Uruchom `python3 apps/strony/scripts/demo-pizzeria/build.py`.
3. Zatwierdź oba pliki (`tresc.json` i `public/demo/pizzeria.html`) i wypchnij. Serwer sam buduje nową wersję.

W tekstach: `*gwiazdki*` dają kursywę w kolorze akcentu, `\n` łamie wiersz. Przycisk z wypełnionym `link` staje się prawdziwym linkiem (telefon, mapa, rezerwacja); z pustym pokazuje tylko notkę, że to strona pokazowa.

Zmiana wyglądu albo ruchu (kolory, kroje, animacje) to zmiana w szablonie `styl3d-pizza.html`. Dotyczy wtedy wszystkich stron w tym stylu - po zmianie przebuduj każdą.

## Jak wymienić zdjęcie

1. Zdjęcie musi być na **jednolitym niebieskim tle** (około `#004BF6`), cały obiekt w kadrze z marginesem, miękkie równe światło, bez napisów. Wzór opisu do generatora obrazów: „widok z góry, cała pizza neapolitańska [składniki], na środku, płaskie jednolite niebieskie tło, miękkie światło studyjne, bez rekwizytów, bez tekstu, kwadrat”.
2. Wytnij: `python3 apps/strony/scripts/demo-wspolne/wytnij_3d.py pizza zdjecie.jpg nazwa apps/strony/public/demo/pizzeria`. Powstają `p-nazwa.webp` (duża, na górę) i `t-nazwa.webp` (mała, do karty).
3. Wpisz nazwę pliku w `tresc.json` i przebuduj stronę.

Kula ciasta: polecenie `kula`. Arkusz składników (kilka składników na jednym zdjęciu, osobno, bez stykania): polecenie `skladniki` - powstają `i00.webp`, `i01.webp` i dalej. Szablon używa numerów `i00-i02`, `i04-i08`, `i11-i14`, więc po wymianie arkusza sprawdź, czy pod tymi numerami są sensowne składniki.

## Jak zrobić nową stronę w tym stylu

1. Skopiuj katalog `scripts/demo-pizzeria` jako `scripts/demo-<nazwa>`.
2. W nowym `tresc.json` ustaw `plik` (`<nazwa>.html`) i `zasoby` (`<nazwa>/`), wpisz treść klienta.
3. Zdjęcia klienta wytnij do `public/demo/<nazwa>/`. Składniki i kulę ciasta można skopiować z `public/demo/pizzeria/`.
4. Uruchom `build.py` z nowego katalogu.
5. Krótki adres bez `.html`: dopisz wpis w `rewrites()` w `next.config.mjs`.

Ograniczenia stylu: od 1 do 6 pizz na górze, dokładnie 3 wielkie napisy, 3 rozdziały i 4 kadry sekwencji. Liczba pozycji w karcie dowolna.

## Sprawdzenie przed wysłaniem linku

- komputer 1440 px i telefon 390 px: brak poziomego przewijania, brak błędów w konsoli,
- włączone „ogranicz ruch” w systemie: strona czytelna bez animacji,
- każde zdjęcie z `tresc.json` istnieje (`build.py` sam to sprawdza).

Stan na 10.12.2026: sprawdzone na zrzutach z Chrome (komputer i telefon). Na prawdziwym iPhonie nie było testu.
