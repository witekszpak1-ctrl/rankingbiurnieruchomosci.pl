-- Badanie fraz w Google (robot: katalog seo-keywords, DataForSEO Labs): liczba wyszukiwań, trudność, intencja i adres
-- naszej strony, która odpowiada na frazę (null = nie mamy). Panel: /admin/seo. Idempotentny.
create table if not exists geo.keywords (
  industry      text not null check (industry in ('nieruchomosci', 'rachunkowe', 'oze', 'remonty', 'budowlane', 'warsztaty', 'przeprowadzki', 'weterynarze')),
  keyword       text not null check (char_length(keyword) between 1 and 200),
  core_keyword  text check (char_length(core_keyword) <= 200),  -- wspólny rdzeń bardzo podobnych fraz
  search_volume int check (search_volume >= 0),                 -- średnio miesięcznie w Google w Polsce
  difficulty    int check (difficulty between 0 and 100),
  cpc_usd       numeric(8, 2),
  intent        text check (char_length(intent) <= 40),
  trend         int[] not null default '{}',                    -- ostatnie miesiące, od najstarszego
  city          text check (char_length(city) <= 80),
  page_path     text check (char_length(page_path) <= 200),     -- "/" albo "/<miasto>"; null = brak strony
  source        text not null check (source in ('podpowiedzi', 'miasta')),
  checked_at    timestamptz not null default now(),
  primary key (industry, keyword)
);
create index if not exists keywords_volume_idx on geo.keywords (industry, search_volume desc);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant select on geo.keywords to geo_app;
  end if;
  if exists (select 1 from pg_roles where rolname = 'katalog_app') then
    grant select, insert, update, delete on geo.keywords to katalog_app;
  end if;
end
$$;
