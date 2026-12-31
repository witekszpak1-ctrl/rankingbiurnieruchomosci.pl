-- Portal, z którego przyszła wiadomość z formularza /dla-firm (slug branży, np. rachunkowe). Do tej pory portal zgadywaliśmy
-- po NIP, więc wiadomości bez NIP nie dało się przypisać. Starsze wiersze zostają puste (nie wiadomo, skąd przyszły).
-- Wymaga roli właściciela tabeli. Idempotentna. Kod portalu działa też bez tej kolumny (apps/web/lib/requests.ts).
alter table public.requests add column if not exists portal text check (portal ~ '^[a-z0-9-]{2,40}$');
