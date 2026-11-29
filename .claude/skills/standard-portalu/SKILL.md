---
name: standard-portalu
description: Standard każdego portalu katalogu (wszystkie branże jak nieruchomości) - wpis trafia na portal dopiero kompletny (opis, logo i zdjęcie, kontakty, ocena Google, kontrola), kolejność kroków robota, audyt porównawczy z nieruchomościami i lista kontrolna nowego portalu. Użyj przy uruchamianiu nowego portalu, zmianie automatu lub publikacji, przy pytaniu "czemu wpis jest niepełny" i przy cyklicznym sprawdzaniu portali.
---

# Standard portalu (jak nieruchomości)

Wzorcem jest portal nieruchomości (`nieruchomosci`). Każdy inny portal (dziś `rachunkowe`, `oze`, `remonty`,
`budowlane`, `warsztaty`, `przeprowadzki`, `weterynarze`, docelowo 20) przechodzi te same kroki w tej samej kolejności.
Różnice między branżami są tylko w pakiecie branży (`packages/verticals/<branża>/`: frazy, kody PKD, prompty) i w
konfiguracji portalu (`apps/web/portals/<branża>.ts`: teksty, motyw, funkcje). Kod robota jest wspólny.

## 1. Zasada: na portal tylko kompletny wpis

Wpis (`listings`) dostaje status `published` dopiero wtedy, gdy spełnia całą bramkę:

| Warunek | Skąd | Uwagi |
|---|---|---|
| Oficjalna strona firmy, NIP w rejestrze (KRS albo wykaz VAT) | `probe`, `verify` | domena `verified` |
| Opis zwalidowany | sesja opisów (Sonnet) + `katalog validate` kod 0, `katalog import` | bez wymyślonych faktów |
| Minimum faktów o firmie | `settings.publish_min_facts` (domyślnie 6) | |
| Logo i zdjęcie sprawdzone | `katalog contacts` ustawia `brands.image_checked_at` | firma bez logo wchodzi, ale po sprawdzeniu |
| Kontakty pobrane | `katalog contacts` (telefon, e-mail firmowy, media społecznościowe) | |
| Google sprawdzony | `katalog google-reviews` (wiersz w `google_places`) | firma bez profilu w Mapach wchodzi, ale po sprawdzeniu |
| Kontrola po przebiegu bez blokady | `katalog guard` (skoki liczby firm, złe nazwy, firmy z tym samym NIP) | blokada zdejmowana tylko decyzją właściciela |
| Miasto wpisu potwierdzone | `katalog publish-ready` poprawia miasto z faktów | |

Wyłącznik publikacji: `settings.auto_publish` (nieruchomości) i `settings.auto_publish_<branża>` (pozostałe).
Nowy portal startuje z wyłącznikiem `false`; włączenie po audycie z punktu 3 i decyzji właściciela.

## 2. Kolejność kroków robota (każda branża)

1. Zbieranie firm: `collect-sample.yml` (branże) albo `pipeline.yml` (nieruchomości):
   szukanie w Google (LiteScrape) -> sprawdzenie stron (`probe`) -> weryfikacja w rejestrach (`verify`) ->
   strony szczegółowe (`crawl-deep`) -> paczki do opisu (`bundle`).
2. Opisy: zadanie portalu w sesji roboczej (Sonnet, po 3 paczki na pomocnika, `katalog validate`), wyniki do
   repozytorium kolejki (`scripts/queue_sync.sh push-results`).
3. `import.yml` dla każdej branży poza nieruchomościami, w tej kolejności: `katalog import` ->
   `katalog contacts --only-new --ready-only` (logo, zdjęcie, kontakty) -> `katalog google-reviews --ready-only`
   (ocena i opinie z Map) -> `katalog guard` -> `katalog publish-ready` (bramka z punktu 1). Budżet LiteScrape
   1500 zapytań na przebieg (`LITESCRAPE_RUN_BUDGET`), do 150 firm na krok i branżę. `katalog requeue-lost` działa w
   `collect-sample.yml` przed budowaniem paczek. Uzupełnienie wstecz: workflow `backfill-logo-opinie.yml` (ręcznie).
   Bramka: `publish_requires_checks` w `apps/worker/katalog_worker/pipeline.py`, nadpisanie ustawieniem
   `publish_require_checks_<branża>` albo `publication.require_checks` w `vertical.yaml`.
4. Nieruchomości dodatkowo: oferty (`offers.yml`), kolejne miasta z ofert (`extra-cities`), IndexNow po domenie.

Szczegóły automatu, harmonogram i podział pracy między sesjami: `docs/ops/AUTOMAT.md`.

## 3. Audyt porównawczy (po każdej zmianie automatu i raz dziennie w fazie zapełniania)

Uruchom zapytania z `audyt.sql` (w tym katalogu) przez narzędzie Neon (projekt `dark-sound-34207299`, baza
`katalog`, tylko odczyt). Porównaj każdy portal z nieruchomościami. Stan nieruchomości 29.11.2026 (2861 wpisów na
portalu): logo 2677, telefon 2780, e-mail 2332, media społecznościowe 2051, Google sprawdzony 2700, z oceną 2352.

- Drugie zapytanie (`niepelne_na_portalu`) ma dawać 0 dla każdego portalu poza nieruchomościami.
- Jeśli portal ma wyraźnie mniej logo, kontaktów albo ocen niż nieruchomości przy podobnej liczbie wpisów, szukaj
  kroku, który nie działa dla tej branży (workflow bez `--vertical`, krok tylko dla nieruchomości, limit czasu).
- Trzecie zapytanie (`podejrzane_logo`) pokazuje logo, które wyglądają na cudze (portale ogłoszeń, media społecznościowe,
  producenci, fundusze UE, certyfikaty) albo na baner. Robot je odrzuca od 29.11 (`is_foreign_logo`, `_photo_not_logo` w
  `pipeline.py`), ale starsze wpisy mogą je mieć. Przed czyszczeniem sprawdź listę funkcją `is_foreign_logo(url, strona)`
  (nazwa domeny firmy w pliku oznacza jej własne logo), potem `logo_url = null` z wpisem `brand.logo_cleanup` w `audit_log`;
  w nowych branżach także `image_checked_at = null`, żeby `contacts --only-new` wybrał logo jeszcze raz.
- Wynik zapisz w `docs/ops/PROGRESS.md` nazwami: Wpisy, Z opisem, Logo sprawdzone, Z logo, Z telefonem, Z e-mailem,
  Z mediami społecznościowymi, Google sprawdzony, Z oceną Google.

## 4. Gdy na portalu są niepełne wpisy

1. Wyłącz publikację: `update settings set value = 'false'::jsonb where key = 'auto_publish_<branża>'`.
2. Zdejmij niepełne wpisy (wracają do `verified`, z wpisem w `audit_log`, akcja `listing.unpublish`, aktor `claude`)
   i przywróć ich ostatnim opisom status `validated` (publikacja zmienia go na `published`, a bramka szuka
   `validated`), tylko dla firm bez innego opublikowanego wpisu.
3. Uruchom brakujące kroki dla branży (`import.yml` z polem vertical albo polecenia z punktu 2.3).
4. Audyt z punktu 3, potem włącz `auto_publish_<branża>`: `publish-ready` opublikuje wpisy, które przeszły bramkę.
5. Opisz przyczynę i poprawkę w `docs/ops/PROGRESS.md`.

## 5. Nowy portal: lista kontrolna

1. Pakiet branży `packages/verticals/<branża>/` (vertical.yaml z frazami, PKD i unikalną domeną roboczą,
   `geo_prompts`, prompty `daily.md` i `describe.md`), testy `apps/worker/tests/test_verticals_pack.py`.
2. Konfiguracja portalu `apps/web/portals/<branża>.ts`, motyw, ikony (`apps/web/brand/<branża>/`), teksty bez
   słownictwa innych branż (test `apps/web/tests/portal-copy.test.ts`).
3. Projekt Vercel `portal-<branża>` (katalog `apps/web`, zmienna `PORTAL=<branża>`, rola bazy `portal_app`).
4. `auto_publish_<branża>` = false. Próbka firm (zgoda właściciela na koszt), opisy, import z pełnym punktem 2.3.
5. Audyt z punktu 3. Dopiero gdy niepełnych wpisów nie ma, decyzja właściciela o włączeniu publikacji.
6. Zadanie portalu w sesji roboczej (opisy co 4 godziny w fazie zapełniania, potem raz dziennie) i wpis w
   `apps/geo/lib/schedule.ts` (`DESCRIBE_SCHEDULE`).

## 6. Koszty i zasady

- Płatne zapytania LiteScrape: zbieranie, `contacts` (pobieranie stron), `google-reviews` (Mapy). Liczniki w
  `settings.api_usage`, podgląd `/admin/koszty`. Nowe rodzaje zapytań albo większe limity tylko za zgodą właściciela
  (`CLAUDE.md`). Zgoda 29.11.2026: logo, kontakty i oceny Google dla portali 2-8 (ok. 0,8 USD jednorazowo, potem
  tylko nowe firmy).
- Klucz LiteScrape jest w `settings` pod kluczem `litescrape`, polu `apiKey`: przy odczycie zawsze
  `value - 'apiKey'`, nigdy cały wiersz.
- Liczby na stronie i w raportach tylko z danych; przy zbyt małej próbie piszemy, że danych jest za mało.
- Bez długiego myślnika i półpauzy, tylko zwykły łącznik "-".
