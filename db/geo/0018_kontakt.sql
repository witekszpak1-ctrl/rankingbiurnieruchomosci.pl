-- Wiadomości z formularza kontaktowego strony AI Stats (/kontakt). Podgląd i oznaczanie: /admin/kontakt. Idempotentny.
create table if not exists geo.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 120),
  email       text not null check (char_length(email) between 3 and 254),
  company     text check (char_length(company) <= 200),
  topic       text not null check (topic in ('audyt', 'pakiety', 'partner', 'wspolpraca', 'inne')),
  message     text not null check (char_length(message) between 10 and 4000),
  created_at  timestamptz not null default now(),
  handled_at  timestamptz
);
create index if not exists contact_messages_created_idx on geo.contact_messages (created_at desc);
create index if not exists contact_messages_email_idx on geo.contact_messages (lower(email), created_at desc);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant select, insert, update on geo.contact_messages to geo_app;
  end if;
end
$$;
