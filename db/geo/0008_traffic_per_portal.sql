-- Ruch per portal w GeoTrace (/admin/ruch, przegląd, /admin/portale/<slug>/ruch). Wymaga migracji katalogu 0023
-- (kolumna public.page_views.portal) i roli właściciela bazy. Idempotentna.
-- Widoki mają dotychczasowe kolumny i dodatkową kolumnę `portal` (slug portalu). Wiersze bez portalu (sprzed 0023)
-- liczymy jako nieruchomości. Zmiana zestawu kolumn widoku wymaga drop i create, więc je odtwarzamy i nadajemy prawa.
drop view if exists geo.v_traffic_daily;
drop view if exists geo.v_referrers_30d;
drop view if exists geo.v_bot_pages_30d;
drop view if exists geo.v_human_pages_30d;

create view geo.v_traffic_daily as
select ((created_at at time zone 'UTC')::date) as day,
       is_bot,
       bot,
       count(*)::int as views,
       count(distinct visitor)::int as visitors,
       coalesce(portal, 'nieruchomosci') as portal
  from public.page_views
 where created_at > now() - interval '120 days'
 group by 1, 2, 3, 6;

create view geo.v_referrers_30d as
select referrer_host, count(*)::int as views, count(distinct visitor)::int as visitors,
       coalesce(portal, 'nieruchomosci') as portal
  from public.page_views
 where created_at > now() - interval '30 days' and is_bot = false and referrer_host is not null
 group by referrer_host, 4;

create view geo.v_bot_pages_30d as
select coalesce(nullif(bot, ''), 'nieznany bot') as bot,
       split_part(path, '?', 1) as path,
       count(*) filter (where created_at > now() - interval '7 days')::int as views_7d,
       count(*)::int as views_30d,
       coalesce(portal, 'nieruchomosci') as portal
  from public.page_views
 where is_bot = true and created_at > now() - interval '30 days'
 group by 1, 2, 5;

create view geo.v_human_pages_30d as
select split_part(path, '?', 1) as path,
       count(*) filter (where created_at > now() - interval '7 days')::int as views_7d,
       count(*)::int as views_30d,
       coalesce(portal, 'nieruchomosci') as portal
  from public.page_views
 where is_bot = false and created_at > now() - interval '30 days'
 group by 1, 4;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant usage on schema geo to geo_app;
    grant select on geo.v_traffic_daily, geo.v_referrers_30d, geo.v_bot_pages_30d, geo.v_human_pages_30d to geo_app;
  end if;
end
$$;
