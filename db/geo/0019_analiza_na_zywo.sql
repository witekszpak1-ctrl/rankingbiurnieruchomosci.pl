-- Analiza na żywo dla dowolnej strony (darmowy audyt bez konta, decyzja właściciela z 2.12.2026).
-- Odwiedzający wpisuje adres, aplikacja czyta stronę główną (LiteScrape), rozpoznaje nazwę, miasto i branżę,
-- zadaje asystentom AI pytania biblioteki dla tego miasta i liczy audyt. Odpowiedzi trafiają do wspólnej biblioteki
-- (geo.measurements, mentions, citations), a tu zostaje przebieg: stan, wynik do pokazania przez 7 dni i liczniki
-- do limitów (3 analizy dziennie z jednego adresu IP, 100 dziennie na całą stronę).
-- Adresu IP nie zapisujemy: kolumna visitor to skrót HMAC-SHA-256 z IP i tajnego klucza aplikacji.
-- Wymaga roli właściciela bazy. Idempotentna.

create table if not exists geo.live_audits (
  id             uuid primary key default gen_random_uuid(),
  domain         text not null check (char_length(domain) between 3 and 253),
  visitor        text not null check (char_length(visitor) <= 64),
  status         text not null default 'running' check (status in ('running', 'needs_input', 'done', 'failed')),
  stage          text check (char_length(stage) <= 40),
  firm_name      text check (char_length(firm_name) <= 200),
  brand_id       uuid,                                   -- firma z katalogu, gdy domena w nim jest
  city           text check (char_length(city) <= 80),
  industry       text check (char_length(industry) <= 60),
  detected       jsonb not null default '{}'::jsonb,     -- co rozpoznaliśmy na stronie (nazwa, miasto, branża, źródło)
  calls_total    int not null default 0 check (calls_total >= 0),
  calls_done     int not null default 0 check (calls_done >= 0),
  calls_failed   int not null default 0 check (calls_failed >= 0),
  cost_usd       numeric(10, 6),
  result         jsonb,                                  -- gotowy audyt (AuditResult z apps/geo/lib/audit.ts)
  error          text check (char_length(error) <= 500),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  finished_at    timestamptz
);
create index if not exists live_audits_domain_idx on geo.live_audits (domain, created_at desc);
create index if not exists live_audits_visitor_idx on geo.live_audits (visitor, created_at desc);
create index if not exists live_audits_created_idx on geo.live_audits (created_at desc);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant select, insert, update on geo.live_audits to geo_app;
  end if;
end
$$;
