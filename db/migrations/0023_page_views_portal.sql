-- Wejścia na stronę publiczną per portal. Wszystkie portale (jeden kod, zmienna PORTAL na projekt Vercel) zapisują do tej
-- samej tabeli, więc bez tej kolumny ruch różnych portali się miesza. Kolumna `portal` to slug portalu (currentPortal().slug).
-- Wymaga roli właściciela tabeli (alter table), automat jej nie wykona (docs/rozpoznanie.md). Idempotentna.
-- Dotychczasowe wiersze: wejścia sprzed tej migracji liczymy jako portal nieruchomości (jedyny, który wtedy działał).
alter table page_views add column if not exists portal text check (portal is null or char_length(portal) <= 40);
update page_views set portal = 'nieruchomosci' where portal is null;
create index if not exists page_views_portal_created_idx on page_views (portal, created_at);
