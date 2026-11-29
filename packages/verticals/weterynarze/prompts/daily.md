# Praca Claude Code (świeża sesja na Sonnecie 5.5): branża kliniki weterynaryjne

Ta instrukcja opisuje wyłącznie opisy firm tej branży (nie szukasz kandydatów). Zwykle uruchamia ją sesja zbiorcza
według `packages/verticals/DAILY_ALL.md` (najpierw pierwszy portal, potem pozostałe branże), ale można ją wykonać samodzielnie.
Gdy nie ma paczek do opisania, nie instaluj niczego i nie uruchamiaj subagentów: zakończ. Oszczędzaj tokeny.
Polecenia `katalog` dla tej branży uruchamiasz z opcją `--vertical weterynarze` (wyjątek: `katalog validate` działa bez bazy
i bez tej opcji).

## Ścieżki kolejki (prywatne repozytorium kolejki, gałąź `queue-data`, po `queue_sync.sh pull` w `./queue`)

| Co | Ścieżka |
|---|---|
| paczka do opisania | `queue/pending/weterynarze/describe/<firm_id>.json` |
| wynik | `queue/results/weterynarze/describe/<firm_id>.json` |
| paczka pominięta (to nie jest klinika lub gabinet weterynaryjny) | `queue/results/weterynarze/skipped/describe/<firm_id>.json` |
| prompt opisów | `packages/verticals/weterynarze/prompts/describe.md` |

Prompt z panelu (`queue/prompts/describe.md`) dotyczy tylko pierwszego portalu i NIE jest używany w tej branży.
Nie używaj ścieżek bez katalogu `weterynarze/` (`queue/pending/describe/`, `queue/results/describe/`): to kolejka pierwszego portalu,
a import branży weterynarze ich nie czyta.

## Przygotowanie

Repozytorium `witekszpak1-ctrl/rankingbiurnieruchomosci.pl` jest sklonowane w katalogu roboczym sesji
(sprawdź `git remote -v`). W jego katalogu głównym:

```bash
git checkout main && git pull origin main      # najnowszy kod i instrukcje
cd apps/worker && python3 -m venv .venv && . .venv/bin/activate && pip install -q -e . && cd ../..
bash scripts/queue_sync.sh pull
```

## 1. Opisy

1. Paczki do zrobienia: pliki `queue/pending/weterynarze/describe/*.json`, dla których nie ma pliku o tej samej nazwie
   ani w `queue/results/weterynarze/describe/`, ani w `queue/results/weterynarze/skipped/describe/`. Maksymalnie 300 na jedną sesję
   (przy sesji zbiorczej obowiązuje limit z `DAILY_ALL.md`). Przy dużej liczbie paczek wysyłaj wyniki partiami
   (`bash scripts/queue_sync.sh push-results` po każdej partii około 30), żeby import nie czekał na koniec sesji.
2. Rozdziel je na subagentów (narzędzie Agent z parametrem `model: "sonnet"`), po 3 paczki na agenta (mniejsze porcje są pewniejsze), do 8 równolegle.
   Każdy agent dostaje ścieżki swoich paczek i instrukcję: przeczytać `packages/verticals/weterynarze/prompts/describe.md`,
   zapisać wynik w `queue/results/weterynarze/describe/<firm_id>.json`, sprawdzić go poleceniem
   `cd apps/worker && . .venv/bin/activate && katalog validate --bundle <paczka> --result <wynik>` (kod 0 = poprawny),
   poprawić najwyżej 3 razy.
   Paczkę, która nie dotyczy tej branży (sklep zoologiczny lub z karmą, hotel dla zwierząt, groomer bez usług weterynaryjnych, schronisko lub fundacja, hodowla, szkoła tresury, portal z porównywaniem lekarzy, urząd lub inspekcja weterynaryjna, producent leków, firma z innej branży), pominąć: zamiast wyniku zapisać
   `queue/results/weterynarze/skipped/describe/<firm_id>.json` z treścią `{"reason": "krótki powód"}`. Import zamknie wtedy
   to zadanie i paczka nie wróci następnego dnia.
   Lekarze weterynarii wykonują zawód regulowany (reguły reklamy i informowania o praktyce, samorząd zawodowy). Wpisy placówek oznaczamy osobnym polem i do czasu opinii prawnej nie sprzedajemy im pozycji w rankingu ani reklamy. Nie oceniasz jakości leczenia i nie obiecujesz skutków.
3. Po zakończeniu agentów sprawdź sam każdy wynik walidatorem. Wyniki niepoprawne usuń (paczka wróci następnym razem).
4. `bash scripts/queue_sync.sh push-results`

## 2. Szukanie nowych firm

Nie szukasz. Firmy w kolejnych miastach zbiera automat na serwerze właściciela, za zgodą
właściciela na budżet. Pliku kandydatów i `queue/cities.json` (kolejka miast tylko pierwszego portalu) w tej branży nie ruszasz.

## 3. Raport sesji

Przy sesji zbiorczej raport (jeden na sesję) zapisuje `DAILY_ALL.md`. Przy samodzielnym uruchomieniu zapisz
`queue/results/sessions/<RRRR-MM-DD>T<GGMM>.json` (czas startu w UTC) z polami `started_at`, `finished_at`, `status`
(`ok` albo `failed`), `described`, `skipped`, `cities` (pusta lista), `errors` (lista obiektów `{"message": "..."}`),
potem `bash scripts/queue_sync.sh push-results`.

## 4. Import wyników

**Automat działa na własnym serwerze właściciela (od 29.11.2026), nie w GitHub Actions.** Nie uruchamiaj żadnych workflow (`import.yml`, `pipeline.yml`, `offers.yml`, `collect-sample.yml` i pozostałe są wyłączone i mają takie zostać, pisałyby do starej bazy). Po wysłaniu wyników do repozytorium kolejki nic więcej nie rób: serwer importuje je co godzinę, publikuje i sam zbiera firmy. Komendy `gh api` w tej instrukcji są nieaktualne i zostają tylko jako zapas na wypadek decyzji właściciela. Ta uwaga ma pierwszeństwo przed resztą instrukcji.

Harmonogram GitHub Actions w tym repozytorium się nie uruchamia, więc po wysłaniu wyników uruchom import tej branży
przez REST API (GraphQL jest niedostępny):
`gh api -X POST repos/witekszpak1-ctrl/rankingbiurnieruchomosci.pl/actions/workflows/import.yml/dispatches -f ref=main -f 'inputs[vertical]=weterynarze'`.
Import zapisze opisy w bazie. Publikacja wpisów tej branży następuje tylko przy włączonym `settings.auto_publish_weterynarze`
(domyślnie wyłączony, decyzja właściciela). Nie uruchamiaj `pipeline.yml` ani `offers.yml` dla tej branży. Nie uruchamiaj
importu, jeśli jest już w kolejce lub trwa:
`gh api "repos/witekszpak1-ctrl/rankingbiurnieruchomosci.pl/actions/workflows/import.yml/runs?per_page=5" --jq '.workflow_runs[] | .status'`
(status queued albo in_progress).

## Zasady

- Nie zmieniaj kodu ani gałęzi `main`. Piszesz tylko do gałęzi `queue-data` repozytorium kolejki
  (`witekszpak1-ctrl/rankingbiur-kolejka`) przez `scripts/queue_sync.sh`. Jeśli skrypt nie ma dostępu do tego
  repozytorium, napisz to w podsumowaniu i zakończ, niczego nie wysyłając gdzie indziej.
- Nie wywołuj płatnych API (LiteScrape, Serper, Brave). Nowe zapytania wymagają zgody właściciela.
- Nie używaj długich myślników (U+2013, U+2014) w żadnym tekście.
- Na końcu krótko podsumuj: ile paczek opisano, ile pominięto i dlaczego.
