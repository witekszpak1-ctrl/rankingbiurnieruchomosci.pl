# Branża: kliniki estetyczne (`estetyka`)

Stan 31.12.2026: kod, wygląd i pakiet branży gotowe, portal nie działa publicznie. Danych nie zbieraliśmy.
Podgląd na zmyślonych klinikach: https://witekcrm.com/demo/ranking-klinik (kopia statyczna w repo witek-crm, `public/demo/ranking-klinik`).

## Podział (decyzja właściciela 31.12.2026)

Jeden portal, cztery kategorie, bez salonów kosmetycznych. Klinika może być w kilku kategoriach naraz.

| Kategoria | Klucz | Przykłady |
|---|---|---|
| medycyna estetyczna | `aesthetic` | toksyna botulinowa, kwas hialuronowy, mezoterapia |
| chirurgia plastyczna | `plastic` | nos, powieki, piersi, liposukcja |
| dermatologia i laseroterapia | `derma` | blizny, przebarwienia, naczynka |
| przeszczep włosów | `hair` | FUE, FUT, trychologia |

Za pominięciem salonów przemawia też stanowisko Ministerstwa Zdrowia, że zabiegi medycyny estetycznej mogą wykonywać tylko
lekarze ([Gazeta Lekarska, 3.02.2026](https://gazetalekarska.pl/kto-moze-wykonywac-zabiegi-estetyczne-nowe-zasady-resortu-zdrowia/)).

## Zanim portal ruszy

1. Domena. Robocza w pakiecie: `portal-estetyka-witek1.vercel.app`. Po wyborze zmienić ją w `vertical.yaml` i `apps/web/portals/estetyka.ts`,
   dopisać adres e-mail portalu, domenę do mapy w `tests/portal.test.ts` i klucz licznika `pulseSite` (dziś pusty, więc skrypt licznika się nie ładuje).
2. Opinia prawnika (pytania niżej). Bez niej nie publikujemy.
3. Zgoda właściciela na próbkę danych: ok. 0,70 USD (LiteScrape). Ręcznie, `collect-sample.yml`, pole `estetyka`.
4. Baza: wiersz w `verticals`, `auto_publish_estetyka` = false. `apps/geo` i `db/geo` mają listy branż z ograniczeniem CHECK, więc
   potrzebna jest migracja z rolą właściciela.
5. Automat: dopisać `estetyka` w `DAILY_ALL.md`, `collect-scheduled.yml`, `import.yml` i `apps/geo/lib/schedule.ts`, przenieść w
   `tests/test_daily_paths.py` z `PREPARED` do `OTHERS`. Klucz `geo_ranking` w `vertical.yaml` dopisać na końcu: sam wpis
   włącza cotygodniowy płatny pomiar w AI.
6. Dalej lista z `.claude/skills/standard-portalu/SKILL.md`, punkt 5.

## Pytania do prawnika

- Czy niezależny ranking klinik z wynikiem punktowym może być uznany za reklamę podmiotu leczniczego? Art. 14 ustawy o działalności
  leczniczej zabrania cech reklamy w informacji podawanej przez placówkę, a porównania z innymi bywają uznawane za reklamę
  ([omówienie](https://rozdzenski.com/reklama-uslug-medycznych/)). Nie znaleźliśmy źródła, które mówi wprost o niezależnych rankingach.
- Czy płatny profil Premium i odznaki dla klinik zmieniają tę ocenę? Lekarz odpowiada za informacje podawane w jego imieniu przez innych
  ([komentarz NIL do art. 71 KEL](https://nil.org.pl/uploaded_files/art_1736325594_komentarz-art71.pdf)).
- Formularz zapytania: rodzaj zabiegu może być daną o zdrowiu (art. 9 RODO). Dziś tematy są ogólne, a tekst wiadomości nie prosi o stan zdrowia.
- Piksel reklamowy i grupy odbiorców na portalu, z którego wynika zainteresowanie zabiegiem: czy wolno, z jaką zgodą.

## Teksty

Ranking nie ocenia leczenia, efektów ani kwalifikacji lekarzy. Zasady opisów: `packages/verticals/estetyka/prompts/describe.md`.
