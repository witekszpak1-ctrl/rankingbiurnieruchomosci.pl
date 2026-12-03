# Przegląd stron firm (czy proponować nową stronę)

Decyzja właściciela z 3.12.2026: sprawdzić strony firm z katalogu i proponować nową stronę tylko tym, których obecna
strona jest słaba, stara albo nie działa. Najpierw tani przegląd (2 screeny i pomiary strony głównej), dopiero dla
wybranych firm pełne zebranie materiałów i budowa nowej strony.

## Obieg i etapy (`site_reviews.stage`)

| Etap | Kto ustawia | Co znaczy |
|---|---|---|
| `shot` | robot | screeny i pomiary zrobione, paczka czeka na ocenę Claude Code |
| `failed` | robot | strony nie udało się otworzyć; przy błędzie domeny, połączenia, certyfikatu albo kodzie HTTP 4xx/5xx od razu ocena `broken` 1/10, przy przekroczeniu czasu i blokadzie robotów bez oceny |
| `rated` | import ocen | Claude Code ocenił screeny |
| `selected` | właściciel w panelu | wybrana do nowej strony |
| `package` | (następny krok) | robot zbiera wszystkie podstrony, zdjęcia, logo i teksty |
| `built` | (następny krok) | nowa strona gotowa |
| `offered` | właściciel w panelu | oferta wysłana |
| `skipped` | właściciel w panelu | pominięta |

Ocena (`verdict` i `score` 1-10): `broken` 1-3 (nie działa), `replace` 1-4 (do wymiany), `improve` 5-6 (do poprawy),
`good` 7-10 (dobra). Do tego `looks_like` (na który rok wygląda), `defects`, `strengths`, `summary` i `pitch`
(początek wiadomości, tylko przy `replace` i `broken`). Zasady oceny: `packages/site-review/ocena.md`.

## Dane

Migracja `db/migrations/0026_site_reviews.sql` (tylko nowe tabele, bez zmian w istniejących):
- `site_reviews`: jeden wiersz na domenę (etap, ocena, pomiary w `metrics` z `metrics.notes` prostym językiem, błąd,
  liczba prób, notatka właściciela, daty `shot_at`, `rated_at`, `decided_at`);
- `site_review_shots`: screeny JPEG (`desktop`: 1280 px szerokości, pierwsze 2 ekrany; `mobile`: 390 px, pierwszy
  ekran), szacunkowo 100-400 kB na stronę (zależy od zdjęć).

`katalog_app` (panel) ma `select, update` na `site_reviews` i `select` na `site_review_shots`.

## Robot (serwer właściciela)

Potrzebny Chromium: Playwright jest w zależnościach Crawl4AI (albo `pip install -e '.[screens]'` i
`playwright install chromium`); własną przeglądarkę wskazuje zmienna `SCREENSHOT_BROWSER`.

```
katalog site-review shoot --vertical nieruchomosci --limit 50 [--city wroclaw] [--host firma.pl] [--again] [--retry-failed]
scripts/queue_sync.sh push-pending
katalog site-review status --vertical nieruchomosci
```

- Wybiera jedną oficjalną domenę na markę z wpisem w branży (bez odrzuconych i usuniętych), najpierw opublikowane.
- Strony już sprawdzone pomija; `--again` robi ponowny przegląd (zeruje ocenę, zostawia notatkę); `--retry-failed`
  ponawia nieudane (najwyżej 3 próby, kolejna nie wcześniej niż po 20 godzinach).
- Tylko odczyt strony głównej, bez płatnych usług. Pliki paczki: `queue/pending/[<branża>/]site-review/`
  (`<domena>-<shot_id>.json` i 2 pliki JPEG; nieruchomości bez prefiksu branży).
- Import ocen jest częścią `katalog import` (co godzinę); osobno: `katalog site-review import`.

## Ocena (sesja Claude Code w ramach abonamentu)

Instrukcja: `packages/site-review/ocena.md`. Sesja pobiera kolejkę, ogląda oba screeny z pomiarami, zapisuje wynik
w `queue/results/[<branża>/]site-review/<result_file>`, sprawdza go poleceniem `katalog site-review validate` i
wypycha wyniki. Ocena odrzucona przez walidację zostaje w etapie `shot` z opisem błędu w `error`.

## Panel (`/admin/firms`)

- Lista firm: filtry „Przegląd strony” (etap albo „jeszcze nie sprawdzona”) i „Ocena strony” (grupa albo skrót „do
  wymiany albo nie działa”), kolejność „najsłabsze strony najpierw” i „ostatnio sprawdzone strony”, kolumna „Strona
  firmy” z oceną, kafle z liczbami prowadzące do filtrów.
- Karta firmy: sekcja „Przegląd strony” ze screenami (`/admin/zrzut/<domena>/desktop|mobile`, tylko po zalogowaniu),
  oceną, wadami, mocnymi stronami, pomiarami robota, początkiem wiadomości, notatką i przyciskami „Wybierz do nowej
  strony”, „Oferta wysłana”, „Pomiń”, „Cofnij decyzję”. Każda zmiana zapisuje wpis w historii zmian (`audit_log`,
  akcje `site_review.*`).
- Przed migracją panel działa jak dotąd (kolumna pusta, sekcja mówi, że przegląd nie jest włączony).

## Uwagi

- Oferty mailem lub telefonem tylko do firm, które zgodziły się na kontakt handlowy (prawo komunikacji
  elektronicznej); pole `pitch` to szkic, nie wysyłamy go automatycznie.
- Screeny w kolejce zwiększają repozytorium `rankingbiur-kolejka` (szacunkowo 10-40 MB na 100 stron); po imporcie ocen
  pliki JPEG z `queue/pending/.../site-review` można usuwać, screeny zostają w bazie.
