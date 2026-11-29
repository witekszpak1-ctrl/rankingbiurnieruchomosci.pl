# Automat portali (stan 29.11.2026)

**Od 29.11.2026 07:15 UTC pobieranie jest wstrzymane** (decyzja właściciela, przeniesienie na własny serwer, szczegóły i
wznowienie w `DECISIONS.md`). Działają tylko opisy i `import.yml`; zbieranie, oferty, kontakty, oceny Google i pomiary AI
są wyłączone, a limity płatnych API w `settings.api_usage` wynoszą 0. Tabela niżej opisuje stan przed wstrzymaniem.

Jeden kod (`apps/web`, `apps/worker`, pakiety `packages/verticals/<branża>`) obsługuje wszystkie portale. Każdy portal
ma własne zaplanowane zadanie i własną kolejkę przebiegów, więc portale nie blokują się nawzajem. Przy 20 portalach
schemat jest ten sam: nowy portal to pakiet branży, projekt Vercel z `PORTAL=<branża>` i jedno zaplanowane zadanie.

## Elementy

| Co | Gdzie | Jak często |
|---|---|---|
| Zbieranie firm (Google przez LiteScrape, sprawdzenie stron, weryfikacja w rejestrach, paczki do opisu) | GitHub Actions `collect-sample.yml`, osobna kolejka na branżę | z zadania sesji głównej co 4 godziny, gdy na opis czeka mniej niż 90 firm; zapas `collect-scheduled.yml` co 6 godzin |
| Opisy firm (Claude Sonnet, po 3 paczki na pomocnika, walidator `katalog validate`) | zadanie portalu w sesji roboczej "Portale: opisy i zbieranie firm (Sonnet)", bez płatnych zapytań | co 4 godziny na portal (nieruchomości 3 razy dziennie), limit 45 paczek na turę |
| Zapis opisów w bazie i publikacja | GitHub Actions `import.yml`, własna kolejka `katalog-import`, limit 10 minut na krok i branżę | z zadania portalu po każdej turze opisów |
| Przegląd stanu | GeoTrace `/admin` ("Co się dzieje teraz") i `/admin/portale/<branża>` | na żywo |

## Fazy portalu

1. Zapełnianie (teraz, portale 2-8): zbieranie i opisy co 4 godziny, aż portal ma ok. 300 firm z opisem
   albo kończą się miasta.
2. Utrzymanie: jedno zadanie dziennie na portal (nowe firmy, odświeżenie), zmiana harmonogramu zadania na raz dziennie.

## Środowisko i dostęp

Sesja robocza i środowisko "Portale i GeoTrace" mają repozytorium kodu i prywatne repozytorium kolejki
(`witekszpak1-ctrl/rankingbiur-kolejka`). Zadania uruchamiane w świeżych sesjach nie dostają repozytoriów (stąd awarie
z 28.11), dlatego zadania portali trafiają do jednej stałej sesji roboczej na Sonnecie.

## Co psuło się 28-29.11 (naprawione)

- Sesje opisów w świeżym kontenerze bez dostępu do repozytoriów: 0 opisów od 28.11 rano.
- Import we wspólnej kolejce z pipeline: oczekujący import anulowany przez kolejny pipeline.
- Blokada wiersza branży przez zbieranie: import czekał i przekraczał czas.
- Harmonogram GitHub w tym repozytorium odpala nieregularnie: zegarem są zadania sesji, nie cron GitHub.
- Zbieranie w zadaniu portalu: sesja robocza wstrzymywała całe tury (także darmowe opisy), bo płatnego kroku
  nie zatwierdzono w jej rozmowie. Zbieranie przeszło do sesji głównej, zadania portali robią opisy i import.
- Stare przebiegi zbierania (sprzed poprawki z 01:13) trzymały blokadę do 03:00, import warsztatów z 02:38
  przekroczył 10 minut. Po ich zakończeniu import ponowiony.

## Nazwy w raportach

| Nazwa | Znaczenie |
|---|---|
| Znalezione w Google | adresy z wyników wyszukiwania (także portale, sklepy, artykuły) |
| Firmy potwierdzone | strona firmy potwierdzona w rejestrze (KRS albo wykaz podatników VAT) |
| Do sprawdzenia | wygląda na firmę, robot nie był pewien |
| Wpisy w katalogu | firmy przygotowane do portalu |
| Z opisem | wpisy z zapisanym opisem |
| Na portalu | wpisy opublikowane |
