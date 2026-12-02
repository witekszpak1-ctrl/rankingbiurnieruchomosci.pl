-- Jednorazowe maile do laureatów Wyróżnień (pierwsza trójka w mieście) z informacją o miejscu w rankingu, źródle danych
-- i sposobie poprawienia albo usunięcia wpisu (obowiązek informacyjny, art. 14 RODO). Bez oferty handlowej.
-- Decyzja właściciela z 3.12.2026: na razie tylko portal biur nieruchomości, najwyżej 30 maili dziennie, wysyłka dopiero
-- po jego zgodzie (do tego czasu panel /admin/wyroznienia-mail pokazuje tylko podgląd).
-- Jedna wiadomość na firmę i na adres, na zawsze (unikalne indeksy niżej).

create table if not exists award_mails (
  id           uuid primary key default gen_random_uuid(),
  vertical_id  uuid not null references verticals(id),
  brand_id     uuid not null references brands(id) on delete cascade,
  listing_id   uuid references listings(id) on delete set null,
  email        text not null check (char_length(email) between 3 and 254),
  email_norm   text generated always as (lower(trim(email))) stored,
  edition      int not null,
  place        int not null check (place between 1 and 3),
  city_name    text not null check (char_length(city_name) <= 120),
  subject      text not null check (char_length(subject) <= 300),
  status       text not null default 'queued' check (status in ('queued', 'sent', 'bounced', 'failed')),
  error        text check (char_length(error) <= 500),
  message_id   text check (char_length(message_id) <= 300),
  created_at   timestamptz not null default now(),
  sent_at      timestamptz
);
create unique index if not exists award_mails_brand_uidx on award_mails (vertical_id, brand_id);
create unique index if not exists award_mails_email_uidx on award_mails (vertical_id, email_norm);
create index if not exists award_mails_sent_idx on award_mails (sent_at desc);

-- Adresy, do których nie piszemy: wypisani linkiem z maila, odbicia, zgłoszenia spamu, ręcznie dodane.
create table if not exists mail_suppressions (
  email_norm  text primary key check (char_length(email_norm) between 3 and 254 and email_norm = lower(trim(email_norm))),
  reason      text not null check (reason in ('unsubscribe', 'bounce', 'complaint', 'removal_request', 'manual')),
  note        text check (char_length(note) <= 300),
  created_at  timestamptz not null default now()
);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'katalog_app') then
    grant select, insert, update on award_mails, mail_suppressions to katalog_app;
  end if;
end
$$;
