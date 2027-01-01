# Master Dashboard (`apps/geo`, `/admin`)

Jedno centralne miejsce właściciela: portale, wspólny rejestr firm, robot danych, pomiary AI i biznes GeoTrace.
Zbudowane w istniejącej administracji i powłoce z paskiem bocznym (system wyglądu: `docs/geo/wyglad.md`). Wszystkie strony:
`requireAdmin`, `Cache-Control: private, no-store`, bez danych osobowych (wyjątek: `/admin/zgloszenia`), bez płatnych zapytań (tylko odczyt z bazy).

## Migracja `db/geo/0005_master_dashboard.sql` (rola właściciela bazy)

Zastosowanie: `GEO_MIGRATE_URL=<właściciel> npm run migrate` w `apps/geo`. Idempotentna. Wymaga też kolumny `domains.vertical_id` (`db/migrations/0021_multi_vertical.sql`).
Strony bez migracji pokazują komunikat zamiast błędu.

- `geo.portals`: slug, nazwa, adres, domena, projekt Vercel, status (`live`, `private`, `planned`), notatki, kolejność. 8 portali + 10 planowanych
  z tabeli w `docs/ops/DECISIONS.md` (nr 9-18). `geo_app`: select i update.
- Widoki w schemacie `geo`, należące do roli migracji (wykonują się z jej prawami); `geo_app` ma `select` tylko na widokach:
  `v_portal_stats`, `v_portal_cities`, `v_domains_daily`, `v_pipeline_runs`, `v_search_daily`, `v_api_usage`, `v_api_limits`,
  `v_traffic_daily`, `v_referrers_30d`, `v_leads_daily` (sama liczba, bez danych osobowych), `v_requests_count`, `v_claims_count`.
- `geo_app` nadal nie czyta `public.settings` (klucz LiteScrape), `page_views` ani `leads`. `v_api_usage` i `v_api_limits` czytają z `settings`
  wyłącznie klucz `api_usage`.
- `page_views` ma kolumnę `portal` (slug portalu, migracja katalogu `0023_page_views_portal.sql`); widoki ruchu mają ją od `db/geo/0008_traffic_per_portal.sql`. Wiersze bez portalu (sprzed 0023) liczą się jako nieruchomości.
  Zapytania wyszukiwania bez branży (sprzed wielobranżowości) liczone jako nieruchomości.

## Nawigacja

Pulpit (Przegląd całości), Portale (Wszystkie portale; na stronach portali także lista portali), Dane (Robot i kolejki, Koszty API),
Widoczność AI (Przegląd AI, Pomiary, Źródła, Firmy w odpowiedziach), Ruch (Ruch i boty), Biznes (Użytkownicy, Partnerzy, Lista oczekujących).
Dawny przegląd pomiarów przeniesiono do `/admin/ai`.

## Strony

| Adres | Zawartość |
|---|---|
| `/admin` | kafle: portale (działa/prywatne/planowane), firmy, opublikowane profile, domeny wg statusu, odpowiedzi AI i ostatni pomiar, cytowania naszych portali, użytkownicy/konta/pakiety, partnerzy, lista oczekujących, zapytania klientów 30 dni, ludzie i boty 30 dni, boty AI 7 dni, LiteScrape w miesiącu z szacunkiem kosztu, kolejka robota, tabela ostatniego przebiegu każdego etapu z wiekiem; karta "Wymaga uwagi" |
| `/admin/portale` | tabela wszystkich portali (status, adres, domena lub "brak domeny", opublikowane firmy, miasta, domeny, ostatnia aktualizacja danych, linki Vercel `https://vercel.com/witek1/<projekt>` i portal) oraz edycja domeny, statusu i notatek |
| `/admin/portale/[slug]` | profile wg miast (15), domeny wg statusu (kołowy), nowe domeny dziennie z 30 dni, pomiary AI branży (`geo.prompts.industry = slug`), najczęściej wymieniane firmy i cytowania naszego portalu |
| `/admin/robot` | przebiegi z 7 dni z filtrami (`etap`, `status`, `branza`), błędy z treścią, wyszukiwania na dzień per dostawca, kolejki per branża |
| `/admin/koszty` | zużycie API wg miesięcy i rodzajów, szacunek USD dla LiteScrape, inni dostawcy jako liczby, odnośniki do paneli Neon i Vercel |
| `/admin/ruch` | ludzie i boty na dzień (30 dni), najczęstsze boty 7 dni (boty AI oznaczone), źródła wejść 30 dni, unikalni odwiedzający |

## Jak liczymy

- Koszt LiteScrape: 0,15 USD za 1000 zapytań (licznik `litescrape`; bez niego suma podliczników `litescrape:*`). To szacunek, saldo sprawdzamy u dostawcy.
- Kolejka robota: "do sprawdzenia strony" = domena klasy `unknown` i status `candidate`; "do weryfikacji" = `official` lub `uncertain` i `candidate`.
- Unikalni odwiedzający: suma dziennych liczb (sól skrótu zmienia się co dobę, więc dni się nie łączą).
- Boty AI: OAI-SearchBot, ChatGPT-User, GPTBot (OpenAI), Claude/Anthropic, Perplexity (`aiBotGroup` w `lib/master.ts`).

## Alerty "Wymaga uwagi" (`buildAlerts` w `lib/master.ts`)

Nieudane przebiegi z 24 godzin; etap bez przebiegu ponad 26 godzin (etapy nieuruchomione od ponad 7 dni uznajemy za ręczne i pomijamy);
nieudane pomiary AI z 48 godzin (503 podnosi ważność); ostatni pomiar starszy niż 8 dni albo brak pomiarów; portale działające i prywatne bez danych;
portale prywatne bez domeny.

## Kod i testy

`lib/master.ts` (czyste funkcje, testy `tests/master.test.ts`), `lib/master-repo.ts` (zapytania na widokach, jedyny zapis: `updatePortal`),
`app/admin/*`. Sprawdzenie: lokalny PostgreSQL 16 z migracjami, danymi dev i przykładowymi przebiegami, ruchem, `api_usage`; `geo_app` nie czyta
`public.settings`, czyta `geo.v_api_usage`.

## Ruch i boty: dokąd chodzą boty (migracja `0006_settings_bots.sql`)

`/admin/ruch` pokazuje dodatkowo: strony najczęściej odwiedzane przez wszystkie boty AI razem (OAI-SearchBot, ChatGPT-User, GPTBot, Claude, Perplexity),
dla każdego bota osobno jego najpopularniejsze strony (wejścia z 7 i 30 dni) oraz strony najczęściej oglądane przez ludzi. Dane z dwóch widoków
w schemacie `geo`, należących do roli migracji (wykonują się z jej prawami, `geo_app` ma tylko `select`): `v_bot_pages_30d` (bot, ścieżka, `views_7d`, `views_30d`;
bot bez nazwy to "nieznany bot") i `v_human_pages_30d` (ścieżka, `views_7d`, `views_30d`). Ścieżka jest bez parametrów zapytania (`split_part(path, '?', 1)`),
żadnych adresów IP ani danych osobowych. Przed nałożeniem migracji strona pokazuje komunikat zamiast tych sekcji.

## Opisy stron i podpowiedzi

Każda strona administracji ma pod nagłówkiem krótki opis po polsku: co pokazuje i skąd są dane. Mniej oczywiste kafle mają znak "?" z wyjaśnieniem
(parametr `hint` w `StatTile`, `components/ui/ui.tsx`; podpowiedź działa po najechaniu i po fokusie klawiatury).

## Ustawienia (`/admin/ustawienia`, grupa "Ustawienia")

Migracja `0006_settings_bots.sql` (rola właściciela bazy, idempotentna, stosowana jak 0005):

- `geo.secrets` (`name` pk, `ciphertext`, `iv`, `tag`, `last4`, `updated_at`, `updated_by`). `geo_app`: select, insert, update, delete. Nikt inny nie ma dostępu
  (w tym `katalog_app` i portale).
- `geo.portal_tracking` (`portal_slug` fk do `geo.portals`, `meta_pixel_id`, `ga4_id`, `google_ads_id`, `tiktok_pixel_id`, `updated_at`) z ograniczeniami `check`
  na format. `geo_app`: select, insert, update. `katalog_app` (i `portal_app`, jeśli istnieje): `grant usage on schema geo` i `select` tylko na kolumnach
  z identyfikatorami (zapytanie `select *` jest dla portalu odrzucane, portal wybiera kolumny wprost).

### Klucze API (OpenAI, Anthropic)

- AES-256-GCM po stronie aplikacji (`lib/secrets.ts`). Klucz szyfrujący: HKDF-SHA-256 ze zmiennej `GEO_SECRETS_KEY` (najmniej 32 znaki). Nazwa sekretu jest
  danymi uwierzytelnianymi (AAD), więc szyfrogramu nie da się przenieść pod inną nazwę. W bazie: szyfrogram, wektor (12 B), znacznik (16 B) i ostatnie 4 znaki.
- Do przeglądarki nigdy nie trafia wartość, tylko maska ("sk-…a1b2", "sk-ant-…a1b2") i data zapisu. Można wymienić i usunąć klucz. Wartości nie są logowane.
  Format klucza jest sprawdzany lokalnie (bez zapytania do dostawcy, żadnych płatnych wywołań).
- Bez `GEO_SECRETS_KEY` szyfruje klucz wyprowadzony z `GEO_SESSION_SECRET` (od 1.01.2027). Bez obu (albo przy zbyt krótkiej) strona pokazuje, że klucze nie mogą być zapisane, i wyjaśnia zmienną. Zmiana `GEO_SECRETS_KEY` unieważnia zapisane
  klucze (trzeba wpisać je od nowa).
- `getSecret(name)` w `lib/secrets-repo.ts`: odszyfrowany klucz dla kodu serwerowego (na razie nic z niego nie korzysta). Nowego dostawcę dodaje się do listy `PROVIDERS`.

### Piksele per portal

- Formularz per portal: Meta (15-16 cyfr), GA4 (`G-` + 6-12 znaków A-Z0-9), Google Ads (`AW-` + cyfry), TikTok (15-25 znaków A-Z0-9). Walidacja w `lib/pixels.ts`
  i w `check` w bazie; puste pole = narzędzie wyłączone. Żaden wolny tekst nie trafia do skryptu.
- `apps/web`: `lib/portal-tracking.ts` czyta wiersz bieżącego portalu (`currentPortal().slug`) jednym zapytaniem, w pamięci instancji na 300 s. Brak tabeli, uprawnień albo błąd bazy
  to brak pikseli z tego źródła (strona się nie psuje). `getEffectiveTracking()` (`lib/tracking.ts`) łączy identyfikatory portalu z `settings.tracking`
  (portal ma pierwszeństwo dla wpisanych pól); używają jej `/api/sledzenie`, polityka prywatności i Conversions API. Panel analityki portalu nadal edytuje samo `settings.tracking`.
  Token Conversions API należy do piksela z ustawień ogólnych, więc przy innym pikselu portalu zdarzenia serwerowe nie są wysyłane.
- Zgoda: portal ma już baner cookies (`components/CookieConsent.tsx`) z kategoriami statystyki i marketing. Skrypty ładują się wyłącznie po zgodzie na daną kategorię
  (`allowedTools` w `lib/portal-tracking-gate.ts`): GA4 po zgodzie na statystyki, Meta, TikTok i Google Ads po zgodzie na marketing. Konfiguracja idzie do przeglądarki
  przez `/api/sledzenie`, więc HTML stron bez pikseli jest bez zmian. Zmiana identyfikatorów zmienia wersję narzędzi i baner pyta o zgodę ponownie.
- Nowe zmienne: `GEO_SECRETS_KEY` (apps/geo). Portale: bez nowych zmiennych (rola `katalog_app` dostaje `select` na kolumnach przez 0006).

### Sprawdzenie (lokalny PostgreSQL 16)

Zapis klucza: w bazie tylko szyfrogram, HTML bez tekstu jawnego. `katalog_app`: `select` z `geo.secrets` odrzucony, `select` identyfikatorów z `geo.portal_tracking` działa,
`select *` odrzucone. Portal `weterynarze`: bez decyzji i po "Tylko niezbędne" brak skryptów i zapytań do Meta, Google i TikTok; po "Akceptuję wszystkie" skrypty
i zapytania są. Portal nieruchomości (bez pikseli): HTML 7 adresów po usunięciu nazw plików z hashami i identyfikatora budowy identyczny z wersją sprzed zmiany.

## Zgłoszenia z portali (`/admin/zgloszenia`, migracja `0020_zgloszenia.sql`)

Decyzja Witka 31.12.2026: wszystko, co ludzie wysyłają na portalach, trafia do aistats.pl. Jedna skrzynka na zgłoszenia właścicieli
(`owner_claims`), wiadomości z `/dla-firm` (`requests`) i zapytania klientów (`leads`), z kontaktem i treścią.

- Jedyne miejsce AI Stats z danymi osobowymi z portali: widok `geo.v_zgloszenia` czyta tylko ta strona, po `requireAdmin`. `geo_app` nie ma praw
  do tabel, status zmienia funkcja `geo.set_zgloszenie_status` (z wpisem w `audit_log`).
- Portal wiadomości z `/dla-firm`: kolumna `requests.portal` (migracja katalogu 0026). Starsze przypisujemy po NIP, a bez NIP są jako „Portal nieznany”.
- Czerwony licznik w menu i na górze = zgłoszenia nowe i w toku.
- Układ obu skrzynek (Witek 1.01.2027: „zrób porządnie, UX zgodnie z dobrymi praktykami”): lista po lewej, otwarta rozmowa po prawej, na telefonie lista albo rozmowa. Wzór to ekran wiadomości
  z panelu flyilo („Asystent DM”), przepisany na style AI Stats, bo ta aplikacja nie ma Tailwinda. Wspólne klocki: `components/skrzynka`, logika `lib/skrzynka.ts`, style `.ib-*` w `app/globals.css`.
- Zakładki „Czekają” i „Zamknięte”, szukanie, filtr portalu i rodzaju. „Załatwione” i „Odrzuć” od razu otwierają następne zgłoszenie, a „Cofnij” przywraca poprzedni stan.
  Lista pokazuje najwyżej 300 pozycji, starsze znajduje szukanie.
- „Wyślij i oznacz jako załatwione” zamyka zgłoszenie dopiero po udanej wysyłce. Gdy wysyłka się nie uda, treść zostaje w polu.
- E-mail o nowych: `lib/zgloszenia-mail.ts`, co 2 minuty, uruchamia go `instrumentation.ts`. Wysyła Witek CRM
  (`POST /api/webhooks/aistats/zgloszenia`), token `CRM_STATS_TOKEN` ten sam co w „Ruch i boty”. Bez niego maili nie ma. W mailu nie ma danych osobowych, tylko portal, formularz, profil firmy i link.
- Z którego profilu jest wiadomość ze strony „Dla firm”: portal ustala to sam (link `?profil=` albo strona, z której ktoś przyszedł), a nadawca niczego nie podaje. Zapis: pierwsza linia treści „Dotyczy profilu: ...” (`apps/web/lib/requests.ts`, odczyt `splitMessage`). Wejście z menu = „wysłane z formularza ogólnego”, wtedy firmę rozpoznajemy po NIP i treści.
- Kontakt od właściciela: karta firmy i lista firm pokazują imię, telefon i e-mail ze zgłoszeń (bez odrzuconych i próśb o usunięcie). Nigdy nie wpisujemy go do
  `contacts`, bo stamtąd telefon trafia na publiczny profil.
- Nowy portal nie wymaga niczego: zapisuje do tej samej bazy.

## Poczta portali (`/admin/poczta`, migracja `0021_poczta_portali.sql`)

Decyzja Witka 1.01.2027: każdy portal ma własny e-mail w swojej domenie, potwierdzenia i odpowiedzi wychodzą z niego, a zarządza się tym tutaj.

- Adresy: `kontakt@<domena portalu>`, a w rankingu biur nieruchomości `info@` (`lib/poczta.ts`). Wszystkie są przekierowane do jednej skrzynki na SeoHost, `info@rankingbiurnieruchomosci.pl`
  (`h61.seohost.pl`, zmienna `POCZTA_HOST` pozwala to zmienić). Login i hasło skrzynki wpisuje Witek w Ustawieniach, pole „Poczta portali” (`geo.secrets`).
- Co 2 minuty (`lib/poczta-serwer.ts`, uruchamia `instrumentation.ts`): potwierdzenia dla nowych zgłoszeń, odbiór poczty, powiadomienie do Witka przez CRM. Skrzynkę
  czytamy tylko do odczytu.
- Potwierdzenia mają włącznik na stronie. Dostają je tylko zgłoszenia nowsze niż włączenie, jedno na zgłoszenie, najwyżej 150 na dobę. Treść zmieniamy tylko za zgodą Witka.
- Zakładki „Odebrane”, „Wysłane” i „Spam”. Mail staje się przeczytany po kliknięciu, a nie wtedy, gdy strona sama pokaże pierwszy z listy. Mail z rozmowy o zgłoszeniu ma link do niego.
- Odpowiadać można na mail i na zgłoszenie (`/admin/zgloszenia`); odpowiedź człowieka wraca do tego samego zgłoszenia po nagłówku `In-Reply-To`.
- Zatwierdzone odpowiedzi (`sendApproved`): gdy Witek zatwierdzi kilka odpowiedzi naraz, wpisujemy je do `geo.poczta` jako `out`, `odpowiedz`, status `error` z opisem `APPROVED`
  (`lib/poczta-repo.ts`). Aplikacja wysyła je po jednej, co 5 sekund, każdą raz. Wiersz z tym opisem wychodzi sam w ciągu 2 minut, więc wpisujemy go dopiero po zgodzie Witka.
- Dane osobowe: `geo.poczta` czyta tylko administrator. Usuwanie samo: 12 miesięcy przy zapytaniach klientów, 24 pozostałe.
- Maile z odznaką dla biur z pierwszej trójki (Witek 1.01.2027) prowadzi panel flyilo, a wychodzą stąd, z `info@rankingbiurnieruchomosci.pl` (`/api/poczta/odznaka`). flyilo podaje
  jednorazowy numer, a AI Stats samo odbiera treść z flyilo.com, więc nie ma wspólnego klucza i nikt obcy nic tędy nie wyśle. Wysyłka czeka, aż hasło jest wpisane i odbiór poczty działa.
- Nowy portal: wpisana domena w rejestrze portali, przekierowanie na SeoHost i rekordy DNS (MX, SPF, DKIM, DMARC).

## Szczegóły portalu (migracja `0007_portal_detail.sql`)

`/admin/portale/<slug>` to sekcja z zakładkami (te same dane co panel katalogu `apps/web /admin`, ograniczone do branży portalu).
Ramka `components/portal/PortalFrame.tsx` daje przyciski "Otwórz panel portalu" (`<adres portalu>/admin`), "Portal" i "Vercel"; w tabelach są odnośniki
do odpowiednich miejsc w panelu portalu (lista firm, karta firmy, miasta, znalezione strony, kolejka weryfikacji, automat, zapytania, zgłoszenia, wiadomości, oferty).
Decyzje podejmuje się tutaj (od 1.01.2027, `db/geo/0022_zarzadzanie_portalami.sql`, `lib/portal-zarzadzanie.ts`): karta firmy (dodaj, ukryj, usuń z katalogu),
`/domeny` (zatwierdź, odrzuć), `/miasta` (nowe miasto, następne, dokładnie, włącz, wyłącz), `/admin/prompt` (prompt opisów), `/admin/historia` (kto, co, kiedy).
Rola `geo_app` nie pisze do tabel katalogu: zapis idzie przez funkcje bazy, każda zostawia wpis w `audit_log`. Strona portalu odświeża się po najwyżej 5 minutach.
W formularzu z kilkoma przyciskami nie nazywaj pola „id”: React gubi wtedy wartość klikniętego przycisku.
Własny panel `/admin` ma już tylko rankingbiurnieruchomosci.pl (wspólne limity i klucz API, tekst na stronie miasta, oferty). `/admin` pozostałych
portali odsyła do `aistats.pl/admin/portale/<slug>` (`externalAdminUrl` w `apps/web/lib/portal.ts`).

| Adres | Zawartość |
|---|---|
| `/admin/portale/<slug>` | Przegląd: kafle wpisów wg statusu (na stronie, potwierdzona, bez potwierdzenia, nowa, odrzucona, usunięta), kolejki domen, zgłoszenia (nowe i razem), profile wg miast, domeny wg statusu i klasyfikacji, ostatni przebieg każdego etapu, nowe domeny dziennie, pomiary AI |
| `/firmy`, `/firmy/<id>` | lista z filtrami status, miasto, nazwa i stronicowaniem (po 100), karta firmy: forma prawna i status VAT (bez numerów), liczba faktów wg rodzaju, domeny z powodami weryfikacji i klasyfikacji |
| `/domeny` | wszystkie znalezione strony: stany jak w panelu portalu plus kolejka weryfikacji, miasto, szukanie, powody, klasyfikacja, firma |
| `/miasta`, `/miasta/<slug miasta>` | kolejka miast branży, postęp (firmy, w przygotowaniu, strony, ostatnie szukanie), szczegóły miasta |
| `/przebiegi` | przebiegi robota tej branży (etap, status, zakres 1/7/30 dni), błędy, wyszukiwania dziennie |
| `/zgloszenia` | przekierowanie do wspólnej skrzynki `/admin/zgloszenia` z filtrem portalu |
| `/oferty` | tylko nieruchomości (oferty ze stron biur) |
| `/ruch` | każdy portal: ludzie i boty 30 dni, boty 7 dni, źródła wejść (widoki z kolumną `portal`) |

Widoki (schemat `geo`, właściciel roli migracji, `geo_app` ma tylko `select`): `v_portal_firms`, `v_portal_firm_domains`, `v_portal_firm_facts`, `v_portal_domains`,
`v_portal_city_progress`, `v_portal_leads`, `v_portal_claims`, `v_portal_requests`, `v_portal_offers`. Kolumna `vertical` to slug branży; pusta branża domen i przebiegów
to nieruchomości (jak w robocie). Widoki nie zawierają danych osobowych (NIP, nazwy podmiotów, kontakty, treści). Wiadomości od firm (`requests`) nie mają
powiązania z wpisem, więc przypisanie jest po NIP firmy z wpisem w branży, a bez rozpoznanego NIP trafiają do nieruchomości (dokładniej wymagałoby nowej kolumny, czyli zmiany schematu).
Przed migracją 0007 strony pokazują komunikat zamiast błędu (przebiegi działają już na widoku z 0005). Zapytania i filtry: `lib/portal-detail.ts` (czyste, testy `tests/portal-detail.test.ts`),
`lib/portal-detail-repo.ts`.

### Zakres panelu portali (`apps/web /admin`)

Panel każdego portalu pokazywał wcześniej dane wszystkich branż (np. biura nieruchomości w panelu rachunkowych). Poprawione: `lib/admin-scope.ts` (domeny i przebiegi z pustą branżą
to nieruchomości, wpisy po `listings.vertical_id`, marki, oferty, zgłoszenia przez wpis lub markę, wiadomości po NIP) użyte w firmach, karcie firmy (cudzy wpis daje 404 i blokuje akcje),
kolejce weryfikacji, znalezionych stronach, ofertach, miastach (poza nieruchomościami kolejka w `vertical_cities`, także akcje włącz, wyłącz, dokładnie, następne i dodanie),
przeglądzie, automacie, alertach, zgłoszeniach i licznikach. "Ruch" ma teraz każdy portal (kolumna `portal`). Test `apps/web/tests/admin-scope.test.ts`.

## Ruch per portal (migracje katalogu 0023 i geo 0008)

- Wszystkie portale (jeden kod, `PORTAL` na projekt Vercel) zapisują wejścia do wspólnej tabeli `page_views`. `apps/web` (`lib/analytics.ts`) zapisuje teraz `portal = currentPortal().slug`.
  Gdy kolumny jeszcze nie ma (błąd 42703), zapis idzie po staremu bez portalu, a ponowna próba z portalem po minucie; raport w panelu portalu (`/admin/ruch` w `apps/web`) zawęża się do bieżącego portalu dopiero po migracji.
  Wejścia zapisane w oknie bez kolumny mają `portal` pusty i liczą się jako nieruchomości, więc migrację 0023 nakłada się przed wdrożeniem kodu.
- `0023_page_views_portal.sql` (właściciel tabeli): `alter table ... add column if not exists portal`, uzupełnienie `portal = 'nieruchomosci'` dla dotychczasowych wierszy i indeks `(portal, created_at)`. Idempotentna.
- `db/geo/0008_traffic_per_portal.sql`: widoki `v_traffic_daily`, `v_referrers_30d`, `v_bot_pages_30d`, `v_human_pages_30d` odtworzone z kolumną `portal` (`coalesce(portal, 'nieruchomosci')`), prawa `select` dla `geo_app` bez zmian.
  `apps/geo` działa także przed 0008: bez filtra i dla nieruchomości pokazuje stare dane, dla pozostałych portali pustą listę.
- `/admin/ruch`: filtr portalu (`?portal=<slug>`, Wszystkie + każdy portal), `/admin`: kafle "Ruch wg portali (30 dni)", `/admin/portale/<slug>/ruch` dla każdego portalu. Zapytania: `lib/traffic-sql.ts` (slug zawsze parametrem).
  Unikalni odwiedzający w widoku "Wszystkie" to suma po portalach (ta sama osoba na dwóch portalach liczy się dwa razy).
- Konto zalogowane bez roli administratora pod `/admin*` widzi stronę "Brak uprawnień administratora" (`/admin/brak-uprawnien`, e-mail konta i przycisk do `/panel`) zamiast cichego przekierowania na `/`.

## Automat po ludzku: "Co się dzieje teraz" (migracja `0009_automat_status.sql`)

Właściciel nie musi znać nazw technicznych (discover, probe, bundle). Wszystkie etapy robota mają zwykłe polskie nazwy i jednozdaniowe wyjaśnienie
(znak "?" po najechaniu): jedna wspólna mapa w `apps/geo/lib/stages.ts` (`stageLabel`, `stageHint`, `resultSentence`), nieznany etap wraca pod surową nazwą.
Użyte w Przeglądzie całości, Robocie i kolejkach, przebiegach portalu, alertach i filtrach etapów.

Karta "Co się dzieje teraz" (`components/automat/AutomatCard.tsx`) jest na `/admin`, `/admin/robot` (całość) i na przeglądzie portalu `/admin/portale/<slug>` (tylko ta branża):
- zdanie "Teraz:" i tabela przebiegów w toku (od kiedy), alerty zwykłym językiem: "Opisy nie powstają od X godz., a czeka N firm", "Brak sesji Claude od X", "Robot nie działał od X",
  "Przebieg zakończył się błędem", "krok trwa już X, możliwe, że się zawiesił" (progi w `lib/automat-status.ts`, jak w panelu nieruchomości: 14 godz. opisy i sesje, 6 godz. robot);
- co czeka: strony do sprawdzenia, firmy do weryfikacji, firmy czekające na opis, opisy z ostatniej doby i czas ostatniego opisu;
- harmonogram z ostatnim i następnym uruchomieniem liczonym po stronie serwera w Europe/Warsaw (`lib/schedule.ts`, stałe z komentarzem o plikach workflow): szukanie i weryfikacja co godzinę :17,
  zapis opisów co godzinę :47, sesje Claude 6:41, 13:41 i 20:41, oferty 5:07 UTC, pomiar AI w poniedziałek 3:41 UTC, zbieranie nowej branży tylko ręcznie;
- ostatni przebieg każdego kroku z wynikiem w zdaniu ("znaleziono 44 nowe strony, wykonano 15 wyszukiwań") i oś ostatnich 24 godzin.

Migracja `db/geo/0009_automat_status.sql` (rola właściciela bazy, idempotentna) dodaje widok `geo.v_automat_queue`: per branża liczba opisów czekających i w pracy w kolejce, napisane opisy (razem i z 24 godzin), czas ostatniego opisu i zapisu.
Tylko liczby i daty, `select` dla `geo_app`. Bez niej karta działa dalej (przebiegi, harmonogram), a zamiast liczb kolejki opisów pokazuje komunikat. Wyniki sesji czekające na zapis nie są w bazie (leżą w plikach kolejki), więc ich nie liczymy.
Testy: `tests/stages.test.ts` (etykiety, zdania, harmonogram, alerty, oś czasu). Bez płatnych zapytań.
