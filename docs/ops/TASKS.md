# Zadania

Status: `[x]` zrobione, `[~]` w toku, `[ ]` do zrobienia, `[!]` zablokowane (powód w BLOCKERS.md).
Każdy agent zaczyna od tego pliku i kończy jego aktualizacją w tym samym commicie co zmiana.

## Platforma GEO

- [~] Przegląd stron firm pod nowe strony (3.12, `docs/przeglad-stron.md`): kod gotowy na gałęzi `claude/gifted-shannon-gldz6e`; do zrobienia za zgodą właściciela: migracja 0026 na serwerze, Chromium w obrazie robota, próba na 50 stronach i kalibracja ocen z właścicielem, potem harmonogram `site-review shoot` i krok „zbieranie materiałów” dla wybranych firm.
- [x] Złe nazwy firm na nowych portalach (29.11): "przeprowadzki3", "przeprowadzki4", "small business", "Twoja Firma Remontowo Budowlana" zdjęte z portali; z treści paczek 3 z nich to strony zbierające zlecenia, a nie firmy (adres "00-000", ogólny tekst, brak nazwy), więc zostają zdjęte. `is_bad_name` odrzuca słowo branży, nazwy z szablonów stron i słowo małymi literami z numerem, a `publish-ready` nie publikuje wpisu ze złą nazwą (licznik `bad_name`). Do decyzji: opublikowana "Wulkanizacja" (warsztaty) i "instalujesz.pl" (oze) do zmiany nazwy przez `names-report`.
- [x] Pobieranie wznowione 29.11 na własnym serwerze właściciela (`DECISIONS.md`); workflow w GitHub Actions zostają wyłączone, monitoring AI wyłączony.
- [ ] Szybsze `katalog contacts` dla nowych branż: dziś strony pobierane po kolei, ok. 40 s na firmę, w imporcie limit 10 minut daje ok. 15 firm na branżę na przebieg (29.11). Równoległe pobieranie różnych domen (np. 4 naraz, ta sama liczba płatnych zapytań), z zachowaniem odstępu w obrębie jednej domeny i osobnym połączeniem do bazy na wątek. Testy w `apps/worker/tests`.
- [x] Import i publish-ready bez zawieszeń (scalone 29.11): `ensure_vertical` nie blokuje już wiersza branży, wcześniejsze wyjście publish-ready, limit 10 minut na polecenie, własna kolejka `katalog-import`; import wszystkich branż 29.11 04:06 UTC w 5 minut
- [x] Ruch per portal (scalone, 0023 i 0008 na produkcji): `page_views.portal` (migracja `db/migrations/0023_page_views_portal.sql`, właściciel tabeli, przed wdrożeniem kodu), widoki `db/geo/0008_traffic_per_portal.sql` (właściciel bazy, `npm run migrate` w `apps/geo`), filtr portalu w `/admin/ruch`, kafle w przeglądzie, ruch w każdym portalu, strona "Brak uprawnień administratora"
- [x] Szczegóły portalu w GeoTrace (`/admin/portale/<slug>/...`, scalone, 0007 na produkcji): zakładki firmy, domeny, miasta, przebiegi, zgłoszenia, oferty, ruch; migracja `db/geo/0007_portal_detail.sql` do nałożenia przez właściciela (`npm run migrate` w `apps/geo`); poprawiony zakres branży w panelu portali (`apps/web`)
- [x] Schemat `geo`: użytkownicy, konta, pakiety z uprawnieniami w JSON, abonamenty, płatności, program partnerski
- [x] Program partnerski: link, kliknięcia, przypisanie, prowizje 20% dożywotnio, zwroty, panel partnera, wypłaty
- [x] Webhook Stripe (płatność, zwrot, obciążenie zwrotne), idempotentny
- [x] Logowanie i rejestracja firm i partnerów
- [x] Wdrożenie: projekt Vercel `geotrace` (katalog `apps/geo`, region fra1, prywatny do czasu domeny,
      adres https://geotrace-witek1.vercel.app), schemat `geo` 0001-0003 na bazie produkcyjnej, rola `geo_app`
- [x] Pierwsze konto administratora GeoTrace (właściciel ma dostęp do `/admin`)
- [x] Nazwa robocza GeoTrace (geotrace.pl wolna 28.11, niekupiona)
- [x] Rejestr pytań i pomiarów AI (`db/geo/0002_measurements.sql`), klucz pamięci podręcznej i wskaźniki z przedziałem niepewności (`apps/geo/lib/measure.ts`)
- [x] Adapter DataForSEO LLM Scraper (1.12.2026): platforma `chatgpt` w `geo-measure` (kolejka standardowa, czekanie do
      50 min), `katalog dataforseo-check` (saldo, język polski, z `--ask` jedno pytanie). Konto założone, 1 USD na próbę.
- [x] Pomiar Claude przez API Anthropic (1.12.2026): platforma `claude` (tryb api, web search), `katalog claude-check`.
- [ ] Na serwerze: dane dostępowe DataForSEO i klucz Anthropic w `/data/*.env`, pakiet `anthropic` w obrazie robota,
      cotygodniowe zadanie `geo` z `--platforms gemini,google_ai_mode,google_ai_overview,chatgpt,claude`; pierwszy test
      `dataforseo-check` (sprawdzić, czy polski jest na liście języków) i `claude-check`
- [x] Test LiteScrape (28.11, 14 zapytań): Gemini, Google AI Mode i AI Overview działają po polsku (raport
      `queue/results/reports/ai-check-2026-11-28T0453.json` w repozytorium kolejki). ChatGPT w LiteScrape nie ma.
- [x] Adapter pomiarów LiteScrape (Gemini, AI Mode, AI Overview) zapisujący do geo.measurements, mentions, citations:
      `katalog geo-measure --cities N --platforms gemini,google_ai_mode,google_ai_overview --per-city-prompts K --max-calls M
      --max-age-days 7 --save-raw KATALOG --dry-run` (`apps/worker/katalog_worker/geo_measure.py`). Płatne: twardy limit 50 zapytań,
      domyślnie 20; świeży pomiar (ten sam klucz pamięci co w `apps/geo/lib/measure.ts`) jest używany ponownie. Nie uruchamiany
      automatycznie w CI. Parsery tolerancyjne - kształt `text_blocks`, `references`, `ai_overview` do potwierdzenia na żywo (`--save-raw`).
- [x] Monitoring co tydzień (poniedziałek): workflow geo-measure z harmonogramem (cron pon. 03:41 UTC, 20 miast, 4 pytania); jeśli harmonogram GitHub nie ruszy,
      zaplanowana sesja w poniedziałek wypycha gałąź run/geo-measure z parametrami 20 miast, 3 pytania
- [x] Koszt zapytań AI w LiteScrape: pole `billed` to tylko true (zapytanie policzone), jedna odpowiedź = jedno zapytanie z salda (ok. 0,15 USD za 1000); różnicę sprawdzać w saldzie /admin/koszty
- [x] Darmowy audyt: wersja 1 (scalona, 0004 na produkcji) z pomiarów biblioteki i katalogu (bez nowych zapytań) gotowa na gałęzi claude/audyt-mvp (`/audyt`, `/audyt/<domena>`, `docs/geo/audyt.md`, testy i sprawdzenie na lokalnej bazie). Przed scaleniem: właściciel nakłada `db/geo/0004_catalog_read.sql`. Dalej: pomiar na żywo za budżetem, skan strony, rozpoznawanie branży
- [x] Nowy wygląd GeoTrace (28.11): system projektowy, strona główna z prawdziwymi liczbami, raport audytu z celem i historią tygodniową, powłoka z paskiem bocznym dla panelu, partnera i administracji, wykresy w SVG (`docs/geo/wyglad.md`)
- [x] Ustawienia administracji (`/admin/ustawienia`, gałąź `claude/admin-ustawienia`): klucze API OpenAI i Anthropic (szyfrowane, `GEO_SECRETS_KEY`), piksele per portal (Meta, GA4, Google Ads, TikTok) ładowane na portalach po zgodzie, strony odwiedzane przez boty w `/admin/ruch`, opisy stron i podpowiedzi kafli. Przed scaleniem: właściciel nakłada `db/geo/0006_settings_bots.sql` i ustawia `GEO_SECRETS_KEY` w projekcie `geotrace` (`docs/geo/master-dashboard.md`)
- [ ] Wygląd: po starcie pomiarów ChatGPT dodać go do podpisów i pasków liczb
- [x] Edycja danych firmy w `/panel/ustawienia` (28.11, gałąź `claude/panel-ustawienia`): nazwa, domena (normalizacja z ochroną SSRF, bez pobierania), NIP z sumą kontrolną, imię, zmiana hasła; bez migracji. Miasto, branża i telefon czekają na kolumny w `geo.accounts` (migracja właściciela), dziś miasto i branżę ustala katalog z domeny (`docs/geo/panel-klienta.md`)
- [!] Płatności: produkty i ceny w Stripe, Checkout, portal klienta (właściciel na razie nie ma konta Stripe)
- [ ] Faktury zgodne z KSeF (wybór programu do faktur)
- [x] Panel administratora GeoTrace `/admin` (28.11, apps/geo): przegląd, pomiary z filtrami i szczegółami, źródła, firmy (kandydaci do katalogu), lista oczekujących z CSV, użytkownicy z przełącznikiem administratora; tylko odczyt z bazy, bez płatnych zapytań, bez migracji (`docs/geo/panel-admina.md`)
- [x] Silnik uprawnień (`apps/geo/lib/entitlements.ts`): limity z `plans.entitlements`, powrót do Free przy zaległości
- [x] Master Dashboard `/admin` (scalony 28.11, 0005 nałożona na produkcji; `docs/geo/master-dashboard.md`): przegląd całości z alertami, portale (rejestr + szczegóły), robot i kolejki, koszty API, ruch i boty. Tylko odczyt, bez płatnych zapytań. Przed scaleniem: właściciel bazy nakłada `db/geo/0005_master_dashboard.sql` (`npm run migrate` w apps/geo z GEO_MIGRATE_URL; wymaga 0021)
- [ ] Regulamin platformy i programu partnerskiego (prawnik)

## Katalogi

- [x] Portal biur rachunkowych wdrożony prywatnie: projekt Vercel `portal-rachunkowe` (katalog apps/web, PORTAL=rachunkowe,
      rola bazy portal_app z prawami katalog_app), adres https://portal-rachunkowe-witek1.vercel.app (widoczny tylko po
      zalogowaniu do Vercel do czasu domeny i danych)
- [x] Portale 3-8 wdrożone prywatnie (28.11), projekty Vercel portal-<slug>, PORTAL=<slug>, rola portal_app:
      https://portal-oze-witek1.vercel.app, https://portal-remonty-witek1.vercel.app, https://portal-budowlane-witek1.vercel.app,
      https://portal-warsztaty-witek1.vercel.app, https://portal-przeprowadzki-witek1.vercel.app,
      https://portal-weterynarze-witek1.vercel.app (puste do czasu zbierania danych; widoczne po zalogowaniu do Vercel)

- [x] Opinie Google na profilach: tylko ocena, liczba i link (wdrożone 28.11)
- [x] Pytania pomiaru AI dla wszystkich branż (28.11): `geo_prompts` w pakiecie każdej branży, `katalog geo-measure --industry`, workflow `geo-measure.yml` z gałęziami `run/geo-measure-<branża>`; audyt działa dla wpisów dowolnej branży (`docs/geo/silnik-branz.md`). Pomiary innych branż: po zgodzie właściciela na koszt
- [x] Przycisk "sprawdź widoczność w AI" na profilach (scalony), pokazuje się po ustawieniu `NEXT_PUBLIC_GEO_AUDIT_URL` (dziś nieustawione, produkcja bez zmian)
- [!] DNS rankingbiurnieruchomosci.pl do Cloudflare (właściciel: dodanie strony w Cloudflare i zmiana serwerów DNS w aftermarket.pl)

- [x] Teksty portali per branża (28.11): odmiana jednostki, kroki, pytania, kolejność sekcji z konfiguracji portalu, test blokujący słownictwo nieruchomości na innych portalach (`docs/geo/silnik-branz.md`). Konfiguracja z bazy zamiast z kodu: później
- [ ] Motywy i warianty układu per portal (decyzja: portale mają się różnić)
- [x] Profil Premium (scalony, 0022 na produkcji) (render sekcji "Informacje od firmy", podgląd szkicu `/podglad/<token>`, tabela `listing_premium`, testy; opis `docs/geo/profil-premium.md`). Przed scaleniem: właściciel nakłada `db/migrations/0022_listing_premium.sql`. Dalej: zapisy z GeoTrace (migracja z prawami zapisu), generowanie linków podglądu
- [x] Strony miast w ISR: widok domyślny `/[city]` z pamięci podręcznej, filtry i strony (`?cel=`, `?filtr=`, `?strona=`) przez przepisanie na `/widok/[city]` (gałąź claude/premium); po wdrożeniu sprawdzić na Vercelu nagłówki i obciążenie Neona
- [x] Wagi rankingu z konfiguracji portalu (`ranking.weights` w `portals/*.ts`), wyniki nieruchomości bez zmian (test z wartościami referencyjnymi; gałąź claude/premium)
- [ ] Powiadomienia z art. 14 RODO do firm (informacja bez reklamy)
- [~] Silnik wielu branż w stronie (apps/web): branża, nazwy, teksty, dane strukturalne i wygląd z konfiguracji
  - krok 1 zrobiony: konfiguracja portalu (`lib/portal.ts`, `portals/nieruchomosci.ts`), część wspólna (nazwa, adres, meta, llms, manifest, stopka, dane strukturalne, motyw `data-theme`) na konfiguracji, bez zmiany wyglądu; zostaje wybór po domenie, motywy i układy per portal, reszta tekstów (`docs/geo/silnik-branz.md`)
  - krok 2 zrobiony: jeden projekt Vercel na portal (zmienna `PORTAL`, strony ISR bez `headers()`), dane ograniczone do branży portalu (`lib/vertical-scope.ts`), portal `rachunkowe` (`portals/rachunkowe.ts`, motyw `rachunkowe`), flagi funkcji (oferty, blog, raporty, wyróżnienia, cele klienta, mediana prowizji), teksty wspólne z konfiguracji; opis i uruchomienie nowego portalu w `docs/geo/silnik-branz.md`. Zostaje: logo i ikony per portal, wagi rankingu per branża, domena rachunkowych, osobne warianty układu
- [x] Pakiet branży biura rachunkowe (packages/verticals/rachunkowe): konfiguracja, prompty, miasta (28.11; blokery: docs/geo/branza-rachunkowe.md)
- [x] Robot wielobranżowy (28.11, gałąź claude/robot-branze): `domains.vertical_id`, osobna kolejka miast (`vertical_cities`)
      dla branż innych niż nieruchomości, `--vertical` we wszystkich etapach i workflowach, ścieżki kolejki z prefiksem
      branży, próbne zbieranie `collect-sample.yml` z twardym budżetem LiteScrape. Migracja `0021_multi_vertical.sql`
      wymaga roli właściciela bazy (szczegóły i uruchomienie próbki: docs/geo/branza-rachunkowe.md). Zostaje: eksport
      promptu z panelu per branża (prompt rachunkowych jest w pakiecie branży, panel ma jeden)
- [x] Bezpiecznik LiteScrape po awarii 503 z 28.11 (apps/worker): po 5 kolejnych błędach 5xx albo sieci klient wyłącza się
      ("LiteScrape niedostępny (seria błędów 5xx)"), wyszukiwanie 'auto' przechodzi na Serper jak przy 402 i powtarza
      zapytania bez odpowiedzi; zapytanie bez odpowiedzi nie jest zapisywane jako 0 wyników, a miasto bez odpowiedzi
      dostawcy nie dostaje `last_searched_at` (przebieg dostaje status failed i kod wyjścia 1); geo-measure staje po
      3 błędach z rzędu albo po wyłączeniu klienta. Do sprawdzenia: miasta, które 28.11 ok. 08:40 UTC dostały znacznik
      mimo zerowych wyników, trzeba ręcznie wyczyścić (`last_searched_at` w `cities` i `vertical_cities`)
- [ ] Silnik wielu branż, krok 2: wybór portalu po domenie (middleware, stałe zamienione na funkcje), reszta tekstów
      ze stron, motyw i wariant układu dla portalu biur rachunkowych (docs/geo/silnik-branz.md)
- [ ] Próbka 200 biur rachunkowych i raport jakości (zgoda na 2 USD, po robocie wielobranżowym; najpierw 1 miasto)
- [!] Domena portalu biur rachunkowych (właściciel)
- [ ] Kolejne branże według tabeli w DECISIONS.md (nr 3-18), po jednej, każda przez bramkę jakości
  - [x] Pakiety branż i konfiguracje portali nr 3-8 gotowe (28.11): `oze`, `remonty`, `budowlane`, `warsztaty`, `przeprowadzki`,
        `weterynarze` (`packages/verticals/<slug>/`, `apps/web/portals/<slug>.ts`, motyw w `globals.css`, testy). Nazwy marek robocze,
        domeny TBD. Opis, kody PKD z oceną pewności, szacunek zapytań i uwagi prawne: `docs/geo/branze-3-8.md`
  - [ ] Warsztaty bez własnej strony: etap odkrywania firm z Map Google i wpis firmy bez domeny i NIP (zmiana schematu: właściciel bazy), po pomiarze odsetka firm ze stroną w 1 mieście
  - [ ] Weterynarze: opinia prawna (reklama i ranking lekarzy weterynarii) przed publikacją
  - [x] Opisy firm dla wszystkich portali (28.11, gałąź `claude/opisy-branze`): poprawione `prompts/daily.md` branż 2-8 (ścieżki z prefiksem branży, prompt z pakietu zamiast promptu z panelu, listy pominięć per branża), sesja zbiorcza `packages/verticals/DAILY_ALL.md`, `import.yml` co godzinę dla wszystkich branż, testy `test_daily_paths.py`
  - [x] Włączenie `settings.auto_publish_<slug>` dla branż 2-8 (decyzja właściciela 28.11, weterynarze na wyraźne polecenie)
  - [x] Pełny wpis przed publikacją na portalach 2-8 (29.11, scalone): bramka logo i Google sprawdzone, contacts, google-reviews, requeue-lost i guard w `import.yml` per branża, uzupełnienie wstecz; standard w `.claude/skills/standard-portalu`; publikacja włączona z nową bramką 29.11
  - [~] Zapełnianie portali 2-8 (od 29.11): opisy w zadaniu każdego portalu co 4 godziny, zbieranie z zadania sesji głównej, gdy na opis czeka mniej niż 90 firm; po ok. 300 opisach portal na raz dziennie (`docs/ops/AUTOMAT.md`)
  - [x] Harmonogram per portal w GeoTrace ("Co się dzieje teraz", 29.11): opisy każdego portalu co 4 godziny, zbieranie co 4 godziny o :26 UTC, gdy brakuje firm do opisu (`apps/geo/lib/schedule.ts`, `scheduleForPortal`). Do decyzji: próg alertu "brak opisów" 14 godzin jest luźny przy opisach co 4 godziny
  - [x] Logo, ikony i obrazek do udostępniania per portal 3-8 (`apps/web/brand/<slug>/`, `docs/geo/silnik-branz.md`); teksty wspólnych stron poprawione 28.11
  - [!] Domeny i nazwy marek portali 3-8 (właściciel)
  - [x] Próbki portali 3-8 (zgoda właściciela 28.11 na ok. 0,7 USD na branżę): `collect-sample.yml` dla każdej branży (gałęzie run/collect-<branża>, 1 miasto, twardy limit 3000 zapytań na przebieg), uruchomione 28.11; dalej raport jakości per branża

- [ ] Panel portalu (`apps/web/lib/automat-plan.ts`): plan dnia zakłada sesje Claude co 2 godziny i pipeline co 3 godziny, a naprawdę sesje są 3 razy dziennie (6:41, 13:41, 20:41) i pipeline co godzinę (:17); poprawić stałe i testy przypisywania przebiegów (`tests/automat-plan.test.ts`)

## Koszty

- [x] Neon: profile firm w pamięci podręcznej (ISR, wdrożone 28.11); minimum mocy 0,25 (inna sesja, 27.11)
- [ ] Neon: strony miast nadal renderują się przy każdym wejściu (filtry w parametrach adresu); ocenić po raporcie zużycia z 29.11
- [x] GeoTrace: automat po ludzku (28.11, gałąź `claude/automat-po-ludzku`): polskie nazwy etapów z wyjaśnieniem (`lib/stages.ts`), karta "Co się dzieje teraz" z harmonogramem, kolejkami, alertami i osią 24 godzin na `/admin`, `/admin/robot` i w portalu. Migracja `db/geo/0009_automat_status.sql` do nałożenia przez właściciela (przed nią karta działa bez liczb kolejki opisów).
