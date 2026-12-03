-- Przegląd stron firm (decyzja właściciela z 3.12.2026): czy strona firmy jest słaba, stara albo zepsuta, żeby
-- zaproponować nową tylko tam, gdzie stara jest zła. Robot robi 2 screeny strony głównej (komputer i telefon)
-- i darmowe pomiary, sesja Claude Code ocenia screeny, właściciel decyduje w panelu (/admin/firms).
-- Jeden wiersz na domenę: etap i wynik ostatniego przeglądu. Screeny osobno (site_review_shots), żeby lista firm
-- w panelu nie czytała obrazków. Tylko nowe tabele, istniejące bez zmian.

create table if not exists site_reviews (
  domain_id    uuid primary key references domains(id) on delete cascade,
  vertical_id  uuid references verticals(id),
  -- shot: screeny są, czeka na ocenę; rated: oceniona; failed: strona się nie otworzyła;
  -- selected: właściciel chce zrobić nową stronę; package: zebrana cała stara strona (paczka do przebudowy);
  -- built: nowa strona gotowa (podgląd); offered: zaproponowana firmie; skipped: nie proponujemy.
  stage        text not null default 'shot'
               check (stage in ('shot', 'rated', 'failed', 'selected', 'package', 'built', 'offered', 'skipped')),
  -- broken: nie działa; replace: do wymiany; improve: do poprawy; good: dobra, nie ruszamy.
  verdict      text check (verdict in ('broken', 'replace', 'improve', 'good')),
  score        smallint check (score between 1 and 10),
  looks_like   smallint check (looks_like between 1995 and 2100),  -- na który rok wygląda strona
  defects      jsonb not null default '[]'::jsonb,                 -- 3 konkretne wady prostym językiem
  strengths    jsonb not null default '[]'::jsonb,
  summary      text check (char_length(summary) <= 600),
  pitch        text check (char_length(pitch) <= 900),              -- pierwszy akapit wiadomości do firmy
  metrics      jsonb not null default '{}'::jsonb,                 -- pomiary robota (kłódka, telefon, kontakt, stopka...)
  url          text check (char_length(url) <= 500),               -- adres otwarty przez robota
  shot_id      text check (shot_id ~ '^[0-9a-f]{8}$'),             -- przebieg screenów (nazwy plików w kolejce)
  error        text check (char_length(error) <= 500),
  attempts     integer not null default 0 check (attempts >= 0),
  rated_by     text check (char_length(rated_by) <= 100),
  note         text check (char_length(note) <= 1000),             -- uwaga właściciela
  shot_at      timestamptz,
  rated_at     timestamptz,
  decided_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists site_reviews_stage_idx on site_reviews (vertical_id, stage);
create index if not exists site_reviews_verdict_idx on site_reviews (vertical_id, verdict, score);

create table if not exists site_review_shots (
  domain_id  uuid not null references site_reviews(domain_id) on delete cascade,
  kind       text not null check (kind in ('desktop', 'mobile')),
  image      bytea not null,
  width      integer,
  height     integer,
  taken_at   timestamptz not null default now(),
  primary key (domain_id, kind)
);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'katalog_app') then
    grant select, update on site_reviews to katalog_app;
    grant select on site_review_shots to katalog_app;
  end if;
end
$$;
