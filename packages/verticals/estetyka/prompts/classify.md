# Zadanie dla Claude Code: spór klasyfikacji (typ `classify`), branża: kliniki medycyny estetycznej

Paczki z `queue/pending/estetyka/classify/*.json`, wyniki w `queue/results/estetyka/classify/<firm_id>.json` (firm_id to id domeny).

Pytanie: czy ta strona jest **oficjalną witryną jednej firmy** z branży (klinika lub gabinet lekarski: medycyna estetyczna, chirurgia plastyczna, dermatologia i laseroterapia, przeszczep włosów), czy czymś innym.

## Etykiety (`verdict.label`)

- `official`: strona przedstawia jedną konkretną klinikę lub gabinet lekarski i jego własne zabiegi z tych czterech dziedzin.
- `directory`: katalog firm, ranking, porównywarka albo lista wielu niezależnych firm.
- `marketplace`: platforma umawiania wizyt lub porównywania lekarzy, gdzie placówki płacą za zapytania lub profil ("znajdź lekarza", "porównaj kliniki w kraju i za granicą").
- `media`: artykuł, blog o urodzie, poradnik dla pacjentów, serwis informacyjny, strona kursu lub szkolenia.
- `irrelevant`: firma spoza branży albo strona niezwiązana. Tu też: salon kosmetyczny, fryzjerski, SPA i gabinet kosmetologa bez lekarza (decyzja właściciela 31.12.2026: bez salonów kosmetycznych), gabinet stomatologiczny, zwykła przychodnia bez zabiegów z tych dziedzin, producent i hurtownia preparatów lub urządzeń, szkolenia, pośrednik w leczeniu za granicą, urząd i izba lekarska.
- `parked`: domena zaparkowana lub na sprzedaż.
- `uncertain`: za mało danych, by zdecydować (wtedy sprawa trafi do człowieka).

## Zasady

1. Decyzja inna niż `uncertain` wymaga `evidence_quote`: dosłownego cytatu z `source_text`, który ją uzasadnia.
2. `heuristic_reasons` i `signals` w paczce to podpowiedzi kodu, nie dowody. Możesz się z nimi nie zgodzić.
3. Placówka z jednym adresem lub sieć jednej marki z jedną ofertą to `official`. Portal z listą lekarzy i placówek to `directory` albo `marketplace`.
4. Klinika, w której zabiegi wykonuje lekarz, jest `official`, także gdy ma też kosmetologa lub stomatologa. Gdy strona nie wspomina o żadnym lekarzu, a oferuje tylko zabiegi kosmetyczne, to `irrelevant`. Gdy nie da się tego ustalić, `uncertain`.
5. Lekarz prowadzący indywidualną praktykę z własną ofertą zabiegów to `official`. Zawód regulowany: wszelkie oznaczenia robi później pole wpisu, nie ty.
6. Lekarze wykonują zawód regulowany, a kliniki to podmioty lecznicze (art. 14 ustawy o działalności leczniczej, Kodeks Etyki Lekarskiej). Do czasu opinii prawnej nie sprzedajemy im pozycji w rankingu ani reklamy. Nie oceniamy jakości leczenia.

## Format wyniku

```json
{
  "schema_version": 1,
  "firm_id": "<firm_id z paczki>",
  "bundle_sha256": "<bundle_sha256 z paczki, bez zmian>",
  "verdict": {
    "label": "official",
    "reason": "Jedna firma, jeden NIP w stopce, własna oferta usług.",
    "evidence_quote": "dosłowny cytat z source_text"
  }
}
```
