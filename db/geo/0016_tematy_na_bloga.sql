-- Pytania klientów z badania fraz (kolumna question) i tematy artykułów ułożone przez Claude Code (katalog seo-topics).
-- Panel: /admin/seo/blog. Idempotentny. Warunek na question musi zgadzać się z seo_topics.is_question (test to pilnuje).
alter table geo.keywords add column if not exists question boolean generated always as (
  array_length(regexp_split_to_array(btrim(keyword), '\s+'), 1) >= 3
  and keyword ~ '(^| )(jak|ile|czy|co|kiedy|gdzie|dlaczego|jaki|jaka|jakie|który|która|które|koszt|cena|cennik|prowizja|opłaca|odliczyć|przepisy|wzór|bez|podatek|dokumenty|formalności|umowa|opłaty|dofinansowanie|ulga)( |$)'
  and keyword !~ '(zarabia|zarobki|zarobić|praca|pracy|kurs|studia|otworzyć|założyć firm|olx|allegro|castorama|leroy|chemiczn|mężczyzn|człowiek|faceta|forum|pdf|mieszkania na sprzedaż|mieszkanie na sprzedaż|domy na sprzedaż|działki na sprzedaż|klinika weterynaryjna .+ cennik)'
) stored;

create table if not exists geo.blog_topics (
  id            bigint generated always as identity primary key,
  industry      text not null check (industry in ('nieruchomosci', 'rachunkowe', 'oze', 'remonty', 'budowlane', 'warsztaty', 'przeprowadzki', 'weterynarze')),
  title         text not null check (char_length(title) between 5 and 200),
  main_keyword  text not null,
  keywords      text[] not null,
  volume        int not null check (volume >= 0),       -- suma wyszukiwań fraz z grupy, liczona z bazy
  fit           int not null check (fit between 1 and 5), -- jak blisko czytelnikowi do szukania firmy z rankingu
  reason        text check (char_length(reason) <= 600),
  outline       text[] not null default '{}',
  existing_path text check (char_length(existing_path) <= 200), -- wpis, który już mamy na ten temat
  author        text not null check (char_length(author) <= 80),
  created_at    timestamptz not null default now()
);
create index if not exists blog_topics_industry_idx on geo.blog_topics (industry, fit desc, volume desc);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant select on geo.blog_topics to geo_app;
  end if;
  if exists (select 1 from pg_roles where rolname = 'katalog_app') then
    grant select, insert, delete on geo.blog_topics to katalog_app;
  end if;
end
$$;
