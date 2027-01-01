-- Poczta portali w AI Stats (/admin/poczta). Decyzja Witka 1.01.2027: każdy portal ma własny adres w swojej domenie, potwierdzenia
-- i odpowiedzi wychodzą z niego, a wszystkim zarządza się w aistats.pl. Wymaga roli właściciela bazy i migracji 0020. Idempotentna.
--
-- UWAGA, dane osobowe: geo.poczta ma adresy i treść maili. Czyta ją tylko aplikacja AI Stats po requireAdmin; portale nie mają dostępu.
-- Stare maile usuwa aplikacja (lib/poczta.ts): po 12 miesiącach przy zapytaniach klientów, po 24 pozostałe, jak w polityce prywatności.

create table if not exists geo.poczta (
  id          uuid primary key default gen_random_uuid(),
  portal      text references geo.portals (slug) on update cascade,
  direction   text not null check (direction in ('in', 'out')),
  kind        text not null check (kind in ('potwierdzenie', 'odpowiedz', 'mail', 'odebrany')),
  -- Zgłoszenie, którego mail dotyczy (bez klucza obcego, bo są w trzech tabelach katalogu).
  source      text check (source in ('claims', 'requests', 'leads')),
  source_id   uuid,
  -- Odebrany mail: <uidValidity>-<uid> ze skrzynki, żeby nie zapisać go dwa razy.
  box_key     text unique,
  message_id  text check (char_length(message_id) <= 500),
  from_addr   text not null check (char_length(from_addr) <= 320),
  from_name   text check (char_length(from_name) <= 200),
  to_addr     text not null check (char_length(to_addr) <= 1000),
  subject     text not null check (char_length(subject) <= 400),
  body        text not null check (char_length(body) <= 100000),
  attachments jsonb not null default '[]',
  status      text not null check (status in ('sending', 'sent', 'error', 'new', 'read', 'spam')),
  error       text check (char_length(error) <= 400),
  actor       text check (char_length(actor) <= 200),
  created_at  timestamptz not null default now(),
  check ((source is null) = (source_id is null))
);
create index if not exists poczta_created_idx on geo.poczta (created_at desc);
create index if not exists poczta_source_idx on geo.poczta (source, source_id) where source is not null;
create index if not exists poczta_message_idx on geo.poczta (message_id) where message_id is not null;
-- Jedno potwierdzenie na zgłoszenie, także przy dwóch kopiach aplikacji.
create unique index if not exists poczta_potwierdzenie_idx on geo.poczta (source, source_id) where kind = 'potwierdzenie';

-- Jeden wiersz: stan odbioru i włącznik potwierdzeń. Potwierdzenia dostają tylko zgłoszenia nowsze niż chwila włączenia.
create table if not exists geo.poczta_stan (
  id              boolean primary key default true check (id),
  confirm_since   timestamptz,
  uid_validity    text,
  last_uid        bigint not null default 0,
  last_run        timestamptz,
  last_ok         timestamptz,
  error           text check (char_length(error) <= 400)
);
insert into geo.poczta_stan (id) values (true) on conflict do nothing;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant select, insert, update, delete on geo.poczta to geo_app;
    grant select, update on geo.poczta_stan to geo_app;
  end if;
end
$$;
