# Przegląd stron firm: ocena screenów (instrukcja dla sesji Claude Code)

Cel: znaleźć firmy z katalogu, którym warto zaproponować nową stronę. Proponujemy tylko tam, gdzie obecna strona jest
słaba, stara albo zepsuta. Ocena ma być uczciwa: dobrej strony nie oceniamy nisko, żeby było komu sprzedać.

Robot na serwerze już otworzył stronę główną i zrobił 2 screeny oraz pomiary. Ty tylko oglądasz i oceniasz. Nie wchodzisz
na strony firm i nie używasz płatnych usług.

## Kolejność pracy

1. Przygotowanie (raz na sesję):
   `cd apps/worker && python3 -m venv .venv && . .venv/bin/activate && pip install -q -e . && cd ../..`,
   potem `scripts/queue_sync.sh pull` (pobiera kolejkę z repozytorium `rankingbiur-kolejka`).
2. Paczki do oceny: `queue/pending/site-review/*.json` (nieruchomości) i `queue/pending/<branża>/site-review/*.json`.
   Pomiń paczkę, dla której jest już wynik `queue/results/[<branża>/]site-review/<ta sama nazwa>.json`.
3. Dla każdej paczki (najwyżej 100 na sesję):
   - przeczytaj JSON paczki: firma, miasto, branża, adres, `metrics` i `metric_notes` (pomiary prostym językiem);
   - obejrzyj oba screeny z pola `images` (pliki obok paczki): `desktop` to pierwsze 2 ekrany na komputerze
     (1280 px szerokości), `mobile` to pierwszy ekran na telefonie;
   - zapisz wynik w `queue/results/[<branża>/]site-review/<result_file z paczki>`;
   - sprawdź: `cd apps/worker && . .venv/bin/activate && katalog site-review validate --bundle <paczka> --result <wynik>`
     (kod 0 = dobrze; ścieżki podaj od katalogu głównego repozytorium, np. `../../queue/pending/...`).
4. `scripts/queue_sync.sh push-results`. Serwer wczyta oceny przy najbliższym imporcie (co godzinę).

## Jak oceniać

Ocena `score` od 1 do 10 to odpowiedź na pytanie: czy ta strona dobrze sprzedaje usługi firmy dzisiejszemu klientowi,
który wchodzi głównie z telefonu?

| Ocena | Grupa (`verdict`) | Co to znaczy |
|---|---|---|
| 1-3 | `broken` | strona nie działa: błąd, pusta, „konto zawieszone”, strona hostingu w budowie, domena na sprzedaż |
| 1-4 | `replace` | do wymiany: wygląda na starą (sprzed ok. 2016), nie mieści się na telefonie, chaos, nieczytelna, brak kontaktu |
| 5-6 | `improve` | do poprawy: wygląd w porządku, ale są wyraźne braki (kontakt schowany, słabe zdjęcia, ściana tekstu) |
| 7-10 | `good` | dobra, nowoczesna: nie proponujemy nowej |

Na co patrzysz (w tej kolejności):
1. Nowoczesność wyglądu: na który rok wygląda strona (`looks_like`). Typowe oznaki starości: układ wąską kolumną na
   środku, tła z teksturą, cienie i gradienty z lat 2005-2012, czcionki Comic Sans / Times jako główne, przewijane napisy,
   liczniki odwiedzin, migające elementy, zdjęcia małe i rozmazane, menu z obrazków.
2. Telefon: czy screen z telefonu jest czytelny bez powiększania, czy nic nie wychodzi poza ekran. Pomiary mówią, czy
   strona ma ustawienie pod telefon i czy przewija się w bok.
3. Kontakt od razu: czy na pierwszym ekranie (komputer i telefon) widać telefon, przycisk „zadzwoń”, „umów”, „wycena”
   albo formularz.
4. Porządek i czytelność: jasny nagłówek mówiący, czym firma się zajmuje i gdzie; czy da się to zrozumieć w 5 sekund.
5. Zdjęcia: własne i ostre czy rozmazane, rozciągnięte, przypadkowe zdjęcia z internetu.
6. Zaufanie: logo, dane firmy, opinie, certyfikaty.
7. Technika z pomiarów: brak kłódki, wolne ładowanie, niewczytane obrazki, rok w stopce.

Zasady:
- Strona bez ustawienia pod telefon (`mobile_viewport_meta: false`) albo przewijana w bok na telefonie: najwyżej 4.
- Brak kłódki (`https: false`): najwyżej 5.
- Sam rok w stopce nie przesądza: dobra strona może mieć nieaktualny rok, wtedy wspomnij o nim jako o drobiazgu.
- Baner ciasteczek, którego robot nie zamknął, nie obniża oceny.
- Kreator (Wix, carrd i podobne) nie jest wadą sam w sobie; oceniaj wygląd.
- Nie zgaduj tego, czego nie widać na screenach i w pomiarach.

## Wynik (JSON)

```json
{
  "domain_id": "<z paczki>",
  "shot_id": "<z paczki>",
  "score": 3,
  "verdict": "replace",
  "looks_like": 2012,
  "defects": [
    "Na telefonie tekst jest malutki i trzeba powiększać stronę palcami.",
    "Na pierwszym ekranie nie widać telefonu ani przycisku kontaktu.",
    "Zdjęcia ofert są małe i rozmazane."
  ],
  "strengths": ["Jasno napisane, że biuro działa we Wrocławiu od 1998 roku."],
  "summary": "Strona wygląda na zrobioną około 2012 roku i nie jest dostosowana do telefonu.",
  "pitch": "Dzień dobry, oglądałem stronę Biura Kowalski...",
  "rated_by": "claude-code"
}
```

- `defects`: 3 konkretne wady (przy `good` może być 0-2), każda jednym zdaniem, prostym językiem, tak żeby właściciel
  firmy od razu zrozumiał, o co chodzi. Bez żargonu (nie „CTA”, „UX”, „responsywność”; zamiast tego „przycisk
  kontaktu”, „wygoda”, „wygląd na telefonie”).
- `strengths`: 0-3 rzeczy dobre (przydadzą się w rozmowie).
- `summary`: 1-2 zdania dla właściciela katalogu.
- `pitch`: tylko przy `replace` i `broken` (w pozostałych `null`): pierwszy akapit wiadomości do firmy, 2-4 zdania,
  uprzejmie, konkretnie, z jedną-dwiema wadami z listy, bez obietnic i bez cen. Nie piszemy, że strona jest brzydka.
- Teksty po polsku, bez długiego myślnika (—) i półpauzy (–), tylko zwykły łącznik „-”.
