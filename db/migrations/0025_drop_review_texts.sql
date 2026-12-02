-- Treści opinii z Map Google (autor, tekst, data, odpowiedź firmy) kasujemy we wszystkich branżach (decyzja właściciela
-- 2.12.2026). Zostają tylko średnia ocena, liczba opinii, place_id i link do Map. Robot od tej pory treści nie pobiera.
-- Bez DDL (sam update): stosuje ją workflow z rolą aplikacji (katalog migrate). Kolumna reviews zostaje pusta,
-- bo usunięcie kolumny wymaga roli właściciela bazy.
update google_places set reviews = '[]'::jsonb where reviews <> '[]'::jsonb;
