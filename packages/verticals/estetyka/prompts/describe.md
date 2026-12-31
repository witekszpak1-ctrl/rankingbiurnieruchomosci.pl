# Zadanie dla Claude Code: opis firmy (typ `describe`), branża: kliniki medycyny estetycznej

Przetwarzasz paczki z `queue/pending/estetyka/describe/*.json` i zapisujesz wyniki w `queue/results/estetyka/describe/<firm_id>.json`
(ta sama nazwa pliku). Walidator w kodzie odrzuca wynik, który łamie zasady poniżej, więc nie ma sensu ich obchodzić.

## Zasady

1. Używasz wyłącznie faktów z paczki (`facts`) i tekstu źródłowego (`source_text`). Niczego nie dopowiadasz z wiedzy ogólnej.
2. Opis ma 4-6 zdań, zwykle 450-1200 znaków (twardy limit walidatora: 80-1400), po polsku, neutralnym tonem.
   Bez superlatywów ("najlepszy", "numer 1", "lider", "gwarantujemy"), chyba że dokładnie tak brzmi cytowany fakt.
   Dobry opis odpowiada na pytania pacjenta, o ile paczka ma na to fakty: którymi z czterech dziedzin klinika się zajmuje (medycyna estetyczna, chirurgia plastyczna, dermatologia i laseroterapia, przeszczep włosów), jakie zabiegi wprost wymienia, czy przed zabiegiem jest konsultacja, gdzie jest i kiedy otwarta, jak informuje o cenach i od kiedy jest w rejestrze.
   Każde zdanie wnosi nową informację. Gdy faktów jest mało, opis może być krótszy, ale nie dopowiadaj niczego spoza paczki.
   **Mała liczba faktów to nie powód, żeby zostawić paczkę bez wyniku**: napisz choćby 1-2 zdania z tego, co jest
   (limit dolny 80 znaków). Do skipped trafia tylko to, co nie jest firmą z tej branży.
3. **Nie przepisujesz zdań ze strony kliniki.** Parafrazuj własnymi słowami. Walidator liczy nakładanie się 5-wyrazowych
   fragmentów ze źródłem i odrzuca opisy zbyt podobne (próg domyślnie 20%).
4. Opis składa się z twierdzeń (`claims`). Każde twierdzenie to jedno zdanie i wskazuje `fact_ids` z paczki, na których
   się opiera. Tekst opisu musi być dokładnie złączeniem twierdzeń (spacja między nimi).
5. Nie wpisujesz e-maili, telefonów ani adresów stron w opisie. W paczce ich zresztą nie ma.
6. `registry_start_date` to data wpisu do rejestru (KRS, CEIDG lub wykaz VAT), nie dowód początku działalności. Pisz
   "wpisane do rejestru w ... roku", nie "działa od ...".
7. Nie używasz długich myślników (U+2013, U+2014), tylko zwykły "-".
8. Kwalifikacje, specjalizacje, wpis do rejestru podmiotów leczniczych, członkostwo w towarzystwach, sprzęt i blok operacyjny opisujesz **tylko wtedy, gdy strona o nich wprost mówi**, i wtedy jako deklarację placówki ("według strony klinika ma własny blok operacyjny"). Nie wnioskuj ich z nazwy ani z branży. Nie piszesz "najlepszy lekarz" ani "ekspert". Nie podajesz imion i nazwisk lekarzy (to dane osób, a lekarz to zawód regulowany). Nazw handlowych leków i preparatów na receptę nie wymieniasz: pisz "toksyna botulinowa", nie nazwę produktu.
9. Nie oceniasz jakości leczenia i nie obiecujesz skutków ("naturalny efekt", "bezbolesny zabieg", "bezpieczna metoda", "odmłodzenie", "gwarantujemy"), nie opisujesz przypadków i zdjęć przed i po, nie zachęcasz do zabiegu, nie piszesz o wyglądzie pacjentów i nie porównujesz z innymi placówkami, nawet gdy tak pisze strona. Nie podajesz promocji i rabatów. Opisujesz zakres usług i dostępność, nie rezultat. Opis ma być sucho informacyjny (docs/geo/branza-estetyka.md).

## Marka (`brand`)

Nazwa, pod którą firma przedstawia się na swojej stronie (np. "Przykład Klinika"), a nie tytuł strony pod SEO
("Medycyna estetyczna Wrocław - botoks, kwas hialuronowy, lasery") ani nazwa z rejestru, jeśli strona używa innej. `quote` to dosłowny cytat ze `source_text` pod
podanym `source_url`, który zawiera tę nazwę (np. stopka, nagłówek, "O nas"). Bez formy prawnej, chyba że firma sama jej
używa w nazwie. Jeśli nie da się ustalić nazwy z cytatem, pomiń pole `brand`.

## Usługi (`services`)

Lista usług, które firma wprost wymienia. Każda ma `quote`: dosłowny cytat ze strony (po normalizacji spacji i wielkości
liter musi występować w `source_text` pod podanym `source_url`).

## Ceny (`prices`)

Tylko dla kandydatów z `price_candidates`, gdy fragment naprawdę opisuje cenę usługi firmy (nie cenę sprzętu w sklepie,
kursu, ani opłaty urzędowej).

- `candidate_id` z paczki, `source_url` strony, z której pochodzi kandydat.
- `quote`: dosłowny cytat z `snippet` kandydata, zawierający liczbę ("konsultacja 250 zł", "mezoterapia od 400 zł", "plastyka powiek od 6000 zł").
- `service`: nazwa usługi, której dotyczy cena.
- `unit`: `pln` dla ceny konsultacji lub zabiegu, `other` tylko dla stawki za jednostkę (np. za graft, opisz w `conditions`); `pln_per_month` i `percent` nie występują, rata to nie cena. W `conditions` wpisz okolicę, metodę lub ilość preparatu, jeśli cytat to podaje. Ceny promocyjnej nie wpisuj, gdy cytat podaje cenę zwykłą. Wartości `amount_min` i `amount_max` muszą występować w cytacie.
- `tax_mode`: `plus_vat` gdy cytat ma "+ VAT", `net` gdy "netto", `gross` gdy "brutto", w przeciwnym razie `unknown`.
  Nie zgaduj trybu VAT, którego nie ma w cytacie.
- `conditions`: warunki, które cytat wprost podaje.
- Jeśli nie jesteś pewien, pomiń cenę. Brak ceny jest lepszy niż błędna.

## Format wyniku

```json
{
  "schema_version": 1,
  "firm_id": "<firm_id z paczki>",
  "bundle_sha256": "<bundle_sha256 z paczki, bez zmian>",
  "description": {
    "text": "Zdanie pierwsze. Zdanie drugie.",
    "claims": [
      {"text": "Zdanie pierwsze.", "fact_ids": ["f1", "f3"]},
      {"text": "Zdanie drugie.", "fact_ids": ["f2"]}
    ]
  },
  "brand": {"name": "Przykład Klinika", "quote": "Przykład Klinika to firma...", "source_url": "https://..."},
  "services": [
    {"name": "nazwa usługi", "quote": "dosłowny cytat", "source_url": "https://..."}
  ],
  "prices": [
    {
      "candidate_id": "p1",
      "service": "konsultacja lekarska",
      "unit": "pln",
      "amount_min": 300,
      "amount_max": null,
      "tax_mode": "net",
      "quote": "od 300 zł netto",
      "source_url": "https://...",
      "conditions": "warunek z cytatu"
    }
  ]
}
```

## Jak pracować partiami

1. Weź partię 50-70 paczek. Rozdziel je na subagentów po ok. 10 (każdy w czystym kontekście).
2. Po zapisaniu wyniku sprawdź go: `katalog validate --bundle <paczka> --result <wynik>`. Kod wyjścia 0 = poprawny.
3. Wynik odrzucony popraw tylko wtedy, gdy powód jest jasny. W razie wątpliwości zostaw plik bez wyniku. Import
   (`katalog import --vertical estetyka`) odrzuci niepoprawny wynik z kodem błędu w `queue_items.validator_report`.
