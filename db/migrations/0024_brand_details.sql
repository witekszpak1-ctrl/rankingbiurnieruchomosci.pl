-- Cennik i cechy firmy odczytane z jej strony (krok "details"), osobno dla branży, bo lista cech zależy od branży.
-- Dane deterministyczne z dosłownym cytatem i adresem strony; czytają je portale (profil, filtry, ranking).
-- Migracja addytywna i idempotentna. Wymaga roli właściciela bazy (create table): na serwerze zastosować ją przed
-- wypchnięciem kodu na main, bo robot z rolą aplikacji nie ma prawa tworzyć tabel.
create table if not exists brand_details (
  brand_id    uuid not null references brands(id) on delete cascade,
  vertical_id uuid not null references verticals(id) on delete cascade,
  checked_at  timestamptz not null default now(),
  -- false: strony nie udało się pobrać; portale traktują firmę jak niesprawdzoną.
  reachable   boolean not null default true,
  -- [{"key": "gwarancja", "quote": "...", "url": "https://..."}]
  features    jsonb not null default '[]'::jsonb check (jsonb_typeof(features) = 'array'),
  -- Podstrona firmy z cennikiem i przepisane z niej pozycje [{"label": "...", "price": "od 150 zł"}].
  price_url   text,
  price_rows  jsonb not null default '[]'::jsonb check (jsonb_typeof(price_rows) = 'array'),
  primary key (brand_id, vertical_id)
);

create index if not exists brand_details_checked_idx on brand_details (vertical_id, checked_at);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'katalog_app') then
    grant select, insert, update, delete on brand_details to katalog_app;
  end if;
end
$$;
