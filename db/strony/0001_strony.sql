-- Serwis "Strona w 20 minut" (apps/strony): jeden schemat "strony" w tej samej bazie co katalog.
-- Jedna ogólna tabela rekordów (leady, zamówienia, pliki, czaty, analizy, wygenerowane strony, kody logowania,
-- poczta, płatności). Treść rekordu w jsonb, żeby nowe pola nie wymagały kolejnych zmian schematu.
-- Uruchamia właściciel bazy (rola aplikacji nie zakłada schematów). Aplikacja sama próbuje "create ... if not exists"
-- przy pierwszym zapisie, więc na bazie, w której jest właścicielem, ten plik nie jest potrzebny.

create schema if not exists strony;

create table if not exists strony.records (
  kind        text not null check (char_length(kind) between 1 and 20),
  id          text not null check (char_length(id) between 1 and 120),
  slug        text check (char_length(slug) <= 120),
  data        jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (kind, id)
);

create index if not exists records_kind_slug_idx on strony.records (kind, slug, created_at desc);
create index if not exists records_kind_created_idx on strony.records (kind, created_at desc);

-- Rola aplikacji (podmień nazwę, jeśli serwis łączy się inną rolą niż strony_app):
-- grant usage on schema strony to strony_app;
-- grant select, insert, update, delete on strony.records to strony_app;
