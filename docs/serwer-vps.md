# Przeprowadzka rankingu na serwery VPS (OVH)

Plan z 29.11.2026, uzgodniony z właścicielem. Etap 1 obejmuje robota (`apps/worker`), stronę rankingu (`apps/web`) i bazę `katalog`. Reszta projektów (witek-crm, witek-dm-agent, ofertaflow, sell-rent-villa) przyjdzie później.

**Zasady:**
- Każde przełączenie (DNS, wyłączenie harmonogramu na GitHubie, przeniesienie bazy) robimy dopiero na słowo właściciela.
- Hasła, klucze i adresy połączeń nie trafiają do repozytorium ani na czat, tylko do plików `.env` na serwerze (`chmod 600`) albo do Coolify.

Sesja Claude Code w chmurze nie łączy się z serwerami przez SSH. Polecenia z tego planu wykonuje sesja na komputerze właściciela.

## Serwery

| Serwer | Pakiet | Rola |
|---|---|---|
| **robot** | OVH VPS-1 (2 rdzenie, 4 GB) | robot rankingu |
| **główny** | OVH, 8 rdzeni, 32 GB, 400 GB, Ubuntu 24.04 | PostgreSQL, Coolify, strona rankingu, później reszta projektów |

Na obu, zaraz po zakupie:
- użytkownik z `sudo` i logowanie tylko kluczem SSH (`PasswordAuthentication no`, `PermitRootLogin no`),
- `unattended-upgrades`,
- `ufw` (wpuszcza tylko 22, a na głównym też 80 i 443),
- `fail2ban`,
- strefa czasowa `Europe/Warsaw`.

## Krok 1. Robot (serwer robota)

Najprościej i najbezpieczniej jest **zostawić workflowy bez zmian** i uruchamiać je na serwerze jako **runner GitHub Actions na własnym serwerze (self-hosted)**.

**Co to daje:**
- Polski, stały adres IP. Biała lista VAT i KRS przestają blokować.
- Zainstalowane środowisko zostaje między przebiegami. Krok `pip install` trwa sekundy, a katalog roboczy nie znika.
- Limit czasu zadania na własnym runnerze to 5 dni zamiast 6 godzin.
- Sekrety (`DATABASE_URL`, `QUEUE_REPO_TOKEN`, `SERPER_API_KEY`, `BRAVE_API_KEY`) i zmienna `CRAWLER_USER_AGENT` zostają w ustawieniach repozytorium. Na serwerze nie ma kopii.
- Logi każdego przebiegu dalej są w zakładce Actions.

**Harmonogram:** GitHub opóźnia i pomija zadania z `schedule` (27.11 przebiegi z harmonogramu poszły ok. 3 razy na dobę zamiast co godzinę). Dlatego `systemd timer` na serwerze uruchamia workflowy przez `workflow_dispatch` (np. `gh workflow run pipeline.yml`) o stałych porach:
- `pipeline` co godzinę o :17,
- `import` o :47,
- `offers` o 05:07,
- `collect-scheduled` co 6 godzin o :13,
- `geo-measure` w poniedziałki o 03:41.

Do tego wystarczy token z prawem `actions:write` tylko do tego repozytorium, zapisany w pliku `.env` na serwerze. `concurrency: katalog-db` dalej pilnuje, żeby nie szły dwa przebiegi naraz.

**Kroki:**
1. Na serwerze robota zainstalować runnera:
   - Repozytorium, potem Settings, Actions, Runners, New self-hosted runner, Linux x64.
   - Etykiety: `self-hosted`, `ovh-robot`.
   - Usługa systemd: `./svc.sh install && ./svc.sh start`.
   - Konto bez `sudo`.
2. Zainstalować Python 3.12, `git` i `python3-venv`. Później, dla Crawl4AI, Playwright z Chromium.
3. Na osobnej gałęzi zmienić w `pipeline.yml`, `import.yml`, `offers.yml`, `collect-scheduled.yml`, `geo-measure.yml` i `report.yml`:
   - `runs-on: ubuntu-latest` na `runs-on: [self-hosted, ovh-robot]`,
   - `actions/setup-python` zostawić albo zastąpić stałym venv na serwerze.
   - **Usługa `postgres` w `worker-ci.yml` (testy) zostaje na `ubuntu-latest`.** Testy nie muszą chodzić na serwerze.
4. Na serwerze dodać timer systemd z `gh workflow run …` według harmonogramu wyżej.
5. **Przełączenie (na słowo właściciela):**
   - scalić gałąź z punktu 3,
   - wyłączyć bloki `schedule:` w workflowach (zostaje sam `workflow_dispatch`), żeby GitHub nie dublował przebiegów timera,
   - obserwować pierwsze 3 przebiegi w zakładce Actions.
6. Cofnięcie: przywrócić `runs-on: ubuntu-latest` i bloki `schedule:`.

Baza `katalog` w tym kroku zostaje w Neonie. Robot łączy się z nią jak dotąd.

## Krok 2. Serwer główny: PostgreSQL i Coolify

1. **Coolify:** instalacja według dokumentacji Coolify, z własnym proxy (Traefik albo Caddy). Panel tylko po HTTPS, z mocnym hasłem.
2. **PostgreSQL 17 z `pgvector`** (obraz `pgvector/pgvector:pg17`):
   - wolumen na dysku serwera,
   - `listen` tylko na adresie, do którego dostęp ma serwer robota,
   - `ufw allow from <IP robota> to any port 5432` i TLS. Nigdy nie otwierać 5432 dla całego internetu.
3. **Kopie zapasowe:**
   - codzienny `pg_dump -Fc` każdej bazy do Google Cloud Storage (poza OVH), przechowywanie 30 dni,
   - raz w miesiącu próbne odtworzenie,
   - backup OVH serwera głównego włączony.

## Krok 3. Baza `katalog` z Neona na serwer główny

Baza ma ok. 100 MB. Leży w projekcie Neon `dark-sound-34207299` razem z `neondb` (witek-dm-agent) i `grupy_agent`. Przenosimy **tylko `katalog`**.

1. Utworzyć role na serwerze: właściciel (`katalog_owner`, właściciel tabel) i `katalog_app` (aplikacja i robot) z tymi samymi uprawnieniami co w Neonie:
   - robot robi `katalog migrate` rolą aplikacji,
   - DDL wymaga właściciela (`docs/rozpoznanie.md`).
2. Próba: `pg_dump --no-owner --no-acl` z Neona, potem `pg_restore` na serwerze i porównanie liczby wierszy w każdej tabeli.
3. **Przełączenie (na słowo właściciela, w godzinie bez przebiegu robota):**
   - wstrzymać timer robota,
   - zrzut końcowy i odtworzenie,
   - zmienić `DATABASE_URL`: sekret w repozytorium (robot) oraz zmienna strony (Coolify albo Vercel),
   - wznowić timer.
4. Rozszerzenie `pg_stat_statements` warto mieć też na serwerze, bo dzięki niemu namierzyliśmy problem z indeksem w listopadzie.
5. Neon `katalog` zostaje jeszcze 2 tygodnie jako kopia, potem do usunięcia **po decyzji właściciela**.

## Krok 4. Strona rankingu (`apps/web`) w Coolify

**Zmienne:**
- `DATABASE_URL`, `SITE_URL=https://rankingbiurnieruchomosci.pl`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`, `PULSE_SECRET`,
- dla portali dodatkowo `PORTAL=<branża>`.

**Budowanie:** `npm ci && npm run build` w `apps/web`, start `npm start`, Node 22.

**Co zmienia się względem Vercela:**
- Ostrzeżenie o `sslmode`: podać `sslmode=verify-full` albo połączenie lokalne bez TLS w sieci Dockera.
- `middleware.ts` używa nagłówka `x-vercel-ip-country` do kraju wejścia. Poza Vercelem go nie ma, więc trzeba dodać inne źródło kraju (np. nagłówek z Cloudflare albo baza GeoIP w proxy).
- `next.config.mjs`: `outputFileTracingIncludes` dla czcionek okładek bloga. Sprawdzić, czy `/blog/okladka/[file]` działa w `next start`.
- Pamięć podręczna z `lib/memo.ts` działa w jednym procesie Node, więc na jednym serwerze nawet lepiej niż na Vercelu.

**Przełączenie DNS (na słowo właściciela):**
- obniżyć TTL do 300 s dzień wcześniej,
- `rankingbiurnieruchomosci.pl` i `www` na IP serwera głównego,
- certyfikat w Coolify,
- sprawdzić logowanie do `/admin`, statystyki i formularze,
- Vercel zostaje jeszcze tydzień jako zapas.

## Portale branżowe i geotrace

Siedem portali (oze, budowlane, remonty, warsztaty, przeprowadzki, rachunkowe, weterynarze) i geotrace działa dziś tylko pod adresami `*.vercel.app`, bez własnych domen. Adresu `vercel.app` nie da się skierować na własny serwer. Każdy portal przenosimy więc dopiero wtedy, gdy właściciel kupi mu domenę. Do tego czasu portale zostają na Vercelu.

**Konsekwencja dla kroku 3:** Vercel łączy się z bazą z ciągle zmieniających się adresów IP. Gdyby `katalog` był już na serwerze, port 5432 trzeba by otworzyć dla całego internetu.

**Decyzja właściciela (29.11.2026): droga A.** Krok 3 dopiero wtedy, gdy portale dostaną domeny i przejdą na serwer. Do tego czasu strona główna i robot na serwerach łączą się z bazą w Neonie. Druga droga (portale na tymczasowych subdomenach, potem krok 3) została odrzucona.

## Kolejność wykonania (etap 1)

1. Zabezpieczenie obu serwerów (sekcja „Serwery”).
2. Krok 1: robot na serwerze robota. Próbne przebiegi z `workflow_dispatch` na gałęzi testowej, potem przełączenie na słowo właściciela.
3. Krok 2: Coolify na serwerze głównym. PostgreSQL i kopie zapasowe można postawić od razu, ale baza `katalog` zostaje w Neonie.
4. Krok 4: strona rankingu w Coolify z bazą w Neonie (`DATABASE_URL` jak na Vercelu). Najpierw pod adresem testowym Coolify, potem zmiana DNS na słowo właściciela.
5. Krok 3 i portale: później, po zakupie domen dla portali.
