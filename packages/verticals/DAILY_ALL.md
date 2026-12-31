# Sesja zbiorcza Claude Code: opisy firm dla wszystkich portali

Jedna zaplanowana sesja (świeża, Sonnet 5.5) pisze opisy dla nieruchomości i dla ośmiu pozostałych branż. Ta instrukcja
tylko porządkuje kolejność i limity. Szczegóły pracy dla każdej branży są w jej pliku `prompts/daily.md`.
Gdy nigdzie nie ma paczek do opisania, nie instaluj niczego i nie uruchamiaj subagentów: zapisz raport z `described: 0`
i przejdź do kroku 3. Oszczędzaj tokeny. Nie szukasz kandydatów w żadnej z innych branż.

## Przygotowanie

Zapamiętaj czas startu (`date -u +%Y-%m-%dT%H:%M:%SZ`). W katalogu głównym repozytorium
`witekszpak1-ctrl/rankingbiurnieruchomosci.pl` (sprawdź `git remote -v`):

```bash
git checkout main && git pull origin main
cd apps/worker && python3 -m venv .venv && . .venv/bin/activate && pip install -q -e . && cd ../..
bash scripts/queue_sync.sh pull
```

## Ścieżki kolejki

| Branża (slug) | Paczki | Wyniki | Pominięte | Instrukcja i prompt |
|---|---|---|---|---|
| `nieruchomosci` | `queue/pending/describe/*.json` | `queue/results/describe/` | `queue/results/skipped/describe/` | `packages/verticals/nieruchomosci/prompts/daily.md`, prompt z panelu `queue/prompts/describe.md` |
| `rachunkowe`, `oze`, `remonty`, `budowlane`, `warsztaty`, `przeprowadzki`, `weterynarze`, `estetyka` | `queue/pending/<slug>/describe/*.json` | `queue/results/<slug>/describe/` | `queue/results/<slug>/skipped/describe/` | `packages/verticals/<slug>/prompts/daily.md`, prompt `packages/verticals/<slug>/prompts/describe.md` (nie ten z panelu) |

Paczka jest "do zrobienia", gdy nie ma pliku o tej samej nazwie w wynikach ani w pominiętych tej samej branży.

## Krok 1. Nieruchomości (tak jak dotychczas)

Wykonaj sekcję 1 z `packages/verticals/nieruchomosci/prompts/daily.md` bez zmian (subagenci, `katalog validate`,
pomijanie, `push-results`). Nieruchomości mają pierwszeństwo w limicie.

## Krok 2. Pozostałe branże (tylko opisy)

Limit na całą sesję: 300 paczek łącznie ze wszystkich branż (razem z krokiem 1). Wolne miejsce po nieruchomościach
(300 minus opisane i pominięte) dzielisz na pozostałe branże po kolei (round-robin: po 20 paczek z każdej branży
z niepustą kolejką, w kolejności `rachunkowe`, `oze`, `remonty`, `budowlane`, `warsztaty`, `przeprowadzki`,
`weterynarze`, `estetyka`, aż do wyczerpania limitu albo paczek). Branże bez paczek pomijasz bez żadnej pracy.

Dla każdej branży z paczkami wykonaj sekcję 1 jej `packages/verticals/<slug>/prompts/daily.md`: ścieżki z `<slug>/`,
prompt `packages/verticals/<slug>/prompts/describe.md`, lista pominięć specyficzna dla branży, walidator
(`katalog validate --bundle <paczka> --result <wynik>`, kod 0). Subagentów Sonnet możesz łączyć między branżami (do 8
równolegle), ale każdy agent dostaje paczki jednej branży i jej prompt. Po każdej partii około 30 wyników:
`bash scripts/queue_sync.sh push-results` (jeden skrypt wysyła wyniki wszystkich branż naraz).
Zanotuj dla każdej branży: ile opisano, ile pominięto, ile wyników odrzucił walidator.

## Krok 3. Raport sesji (jeden na sesję)

Zapisz `queue/results/sessions/<RRRR-MM-DD>T<GGMM>.json` (czas startu w UTC) w formacie z sekcji 3
`nieruchomosci/prompts/daily.md` (`started_at`, `finished_at`, `status`, `described`, `skipped`, `cities`, `errors`),
gdzie `described` i `skipped` to sumy ze wszystkich branż. Potem `bash scripts/queue_sync.sh push-results`.

## Krok 4. Uruchomienie automatów GitHub

**Automat działa na własnym serwerze właściciela (od 29.11.2026), nie w GitHub Actions.** Nie uruchamiaj żadnych workflow (`import.yml`, `pipeline.yml`, `offers.yml`, `collect-sample.yml` i pozostałe są wyłączone i mają takie zostać, pisałyby do starej bazy). Po wysłaniu wyników do repozytorium kolejki nic więcej nie rób: serwer importuje je co godzinę, publikuje i sam zbiera firmy. Komendy `gh api` w tej instrukcji są nieaktualne i zostają tylko jako zapas na wypadek decyzji właściciela. Ta uwaga ma pierwszeństwo przed resztą instrukcji.

Najpierw reguły z sekcji 4 `nieruchomosci/prompts/daily.md` (bez zmian):

- `pipeline.yml` (przez REST): `gh api -X POST repos/witekszpak1-ctrl/rankingbiurnieruchomosci.pl/actions/workflows/pipeline.yml/dispatches -f ref=main`
  (dotyczy nieruchomości: opisy, publikacja, szukanie miast, nowe paczki).
- `offers.yml` tylko w sesji startującej między 6:00 a 7:59 czasu polskiego.
- Nie uruchamiaj workflow, jeśli ten sam jest już w kolejce lub trwa:
  `gh api "repos/witekszpak1-ctrl/rankingbiurnieruchomosci.pl/actions/workflows/<plik>/runs?per_page=5" --jq '.workflow_runs[] | .status'`
  (status queued albo in_progress).

Potem import dla każdej branży innej niż nieruchomości, która dostała wyniki (opisane lub pominięte) w tej sesji, osobno:

```bash
gh api -X POST repos/witekszpak1-ctrl/rankingbiurnieruchomosci.pl/actions/workflows/import.yml/dispatches -f ref=main -f 'inputs[vertical]=<slug>'
```

Import jest też uruchamiany co godzinę dla wszystkich branż (harmonogram), więc to przyspieszenie, nie warunek.
Nie uruchamiaj `import.yml` dla branży, której nic w tej sesji nie wysłałeś. Przed wywołaniem sprawdź kolejkę
`import.yml/runs` jak wyżej; gdy import już czeka lub trwa, pomiń (obejmie też tę branżę, bo wczytuje całą kolejkę).
Publikacja wpisów branż innych niż nieruchomości następuje tylko przy włączonym `settings.auto_publish_<slug>`
(domyślnie wyłączone, decyzja właściciela); sesja niczego tu nie przełącza.

## Zasady

- Nie zmieniaj kodu ani gałęzi `main`. Piszesz tylko do gałęzi `queue-data` repozytorium kolejki
  (`witekszpak1-ctrl/rankingbiur-kolejka`) przez `scripts/queue_sync.sh`. Bez dostępu do tego repozytorium napisz to
  w podsumowaniu i zakończ, niczego nie wysyłając gdzie indziej.
- Nie wywołuj płatnych API (LiteScrape, Serper, Brave).
- Nie używaj długich myślników (U+2013, U+2014) w żadnym tekście.
- Na końcu krótko podsumuj w tabeli: branża, opisano, pominięto (z powodami), odrzucone przez walidator, uruchomione workflow.
