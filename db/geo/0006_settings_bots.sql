-- Ustawienia i boty (apps/geo, /admin/ustawienia i /admin/ruch). Wymaga roli właściciela bazy. Idempotentna.
--  1) geo.secrets: klucze API dostawców zaszyfrowane AES-256-GCM po stronie aplikacji (klucz w zmiennej GEO_SECRETS_KEY).
--     W bazie leży wyłącznie szyfrogram, wektor, znacznik i ostatnie 4 znaki. Dostęp ma tylko geo_app.
--  2) geo.portal_tracking: identyfikatory pikseli per portal (Meta, GA4, Google Ads, TikTok). Portale (rola katalog_app)
--     czytają WYŁĄCZNIE kolumny z identyfikatorami (grant na kolumnach), nie widzą geo.secrets ani innych tabel geo.
--  3) widoki: strony odwiedzane przez boty i przez ludzi (page_views nie jest czytelne dla geo_app, widoki działają z prawami właściciela).

-- ================================================================ klucze API

create table if not exists geo.secrets (
  name        text primary key check (name ~ '^[a-z0-9_]{2,40}$'),
  ciphertext  bytea not null,
  iv          bytea not null check (octet_length(iv) = 12),
  tag         bytea not null check (octet_length(tag) = 16),
  last4       text not null check (char_length(last4) between 1 and 4),
  updated_at  timestamptz not null default now(),
  updated_by  text check (char_length(updated_by) <= 200)
);

-- ================================================================ piksele per portal

create table if not exists geo.portal_tracking (
  portal_slug     text primary key references geo.portals (slug) on delete cascade,
  meta_pixel_id   text check (meta_pixel_id   ~ '^[0-9]{15,16}$'),
  ga4_id          text check (ga4_id          ~ '^G-[A-Z0-9]{6,12}$'),
  google_ads_id   text check (google_ads_id   ~ '^AW-[0-9]{6,15}$'),
  tiktok_pixel_id text check (tiktok_pixel_id ~ '^[A-Z0-9]{15,25}$'),
  updated_at      timestamptz not null default now()
);

-- ================================================================ widoki: strony wg botów i ludzi

-- Wejścia botów na strony (ścieżka bez parametrów zapytania), osobno 7 i 30 dni. Bot bez nazwy to "nieznany bot".
create or replace view geo.v_bot_pages_30d as
select coalesce(nullif(bot, ''), 'nieznany bot') as bot,
       split_part(path, '?', 1) as path,
       count(*) filter (where created_at > now() - interval '7 days')::int as views_7d,
       count(*)::int as views_30d
  from public.page_views
 where is_bot = true and created_at > now() - interval '30 days'
 group by 1, 2;

-- Wejścia ludzi na strony (bez danych osobowych: sama ścieżka i liczby).
create or replace view geo.v_human_pages_30d as
select split_part(path, '?', 1) as path,
       count(*) filter (where created_at > now() - interval '7 days')::int as views_7d,
       count(*)::int as views_30d
  from public.page_views
 where is_bot = false and created_at > now() - interval '30 days'
 group by 1;

-- ================================================================ uprawnienia

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant usage on schema geo to geo_app;
    grant select, insert, update, delete on geo.secrets to geo_app;
    grant select, insert, update on geo.portal_tracking to geo_app;
    grant select on geo.v_bot_pages_30d, geo.v_human_pages_30d to geo_app;
  end if;
  -- Portale (katalog_app; portal_app, jeśli istnieje jako osobna rola): tylko identyfikatory pikseli, bez dostępu do geo.secrets.
  if exists (select 1 from pg_roles where rolname = 'katalog_app') then
    grant usage on schema geo to katalog_app;
    grant select (portal_slug, meta_pixel_id, ga4_id, google_ads_id, tiktok_pixel_id) on geo.portal_tracking to katalog_app;
  end if;
  if exists (select 1 from pg_roles where rolname = 'portal_app') then
    grant usage on schema geo to portal_app;
    grant select (portal_slug, meta_pixel_id, ga4_id, google_ads_id, tiktok_pixel_id) on geo.portal_tracking to portal_app;
  end if;
end
$$;
