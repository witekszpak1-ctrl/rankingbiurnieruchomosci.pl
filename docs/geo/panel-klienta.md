# Panel klienta GeoTrace: ustawienia (`/panel/ustawienia`)

Zalogowany klient widzi i edytuje dane swojej firmy, imię i hasło. Strona działa na samych danych w bazie, bez płatnych zapytań i bez pobierania stron.

## Pola

| Pole | Gdzie zapisane | Walidacja |
|---|---|---|
| Nazwa firmy | `geo.accounts.name` | wymagana, do 200 znaków, zbędne spacje usuwane |
| Adres strony | `geo.accounts.primary_domain` | `normalizeDomain` z `lib/audit.ts` (sama domena, bez IP, localhost, sieci lokalnych, danych logowania i portów); pole można zostawić puste |
| NIP (opcjonalnie) | `geo.accounts.nip` | 10 cyfr i suma kontrolna (wagi 6,5,7,2,3,4,5,6,7 modulo 11); spacje, myślniki i przedrostek PL są ignorowane |
| Imię | `geo.users.name` | do 120 znaków, puste = brak |
| Hasło | `geo.users.password_hash` | wymaga obecnego hasła, nowe wg `validatePassword` (min. 10 znaków), powtórzenie musi się zgadzać, nowe różne od obecnego |

E-mail do kontaktu to adres logowania (tylko do odczytu). Miasta, branży i telefonu nie zapisujemy: w `geo.accounts` nie ma na to kolumn, a zmiana schematu wymaga właściciela bazy. Dziś miasto i branżę (biura nieruchomości) ustala katalog z domeny. Gdy pojawią się kolejne branże w audycie, potrzebna będzie migracja `geo.accounts` (kolumny `city`, `industry`, `phone`).

## Bezpieczeństwo

- Akcje serwerowe Next.js (`app/panel/ustawienia/actions.ts`) chronią przed CSRF (sprawdzanie źródła żądania) i zaczynają od `requireUser`.
- Własność konta: `update geo.accounts ... where id = $1 and owner_user_id = $2`. Podmiana ukrytego identyfikatora na cudze konto daje 0 zmienionych wierszy i komunikat odmowy; niepoprawny identyfikator jest odrzucany przed zapytaniem.
- Domena nigdy nie jest pobierana z sieci. Po zapisie pulpit i linki do audytu (`/audyt/<domena>`) biorą nową domenę, bo czytają ją z bazy na każde żądanie.
- Zmiana hasła nie unieważnia istniejących sesji (sesja to podpisane ciasteczko bez listy po stronie serwera).

## Testy

`apps/geo/tests/settings.test.ts`: suma kontrolna NIP, czyszczenie NIP, normalizacja i odrzucanie niebezpiecznych domen, nazwa, imię, reguły zmiany hasła. Sprawdzenie na lokalnym PostgreSQL 16: zapis i odczyt, błędne dane, edycja cudzego konta, zmiana hasła i logowanie nowym hasłem.
