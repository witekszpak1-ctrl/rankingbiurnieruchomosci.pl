-- Panel GeoTrace: dni ruchu w czasie tajskim, próbki salda płatnych usług i ich uprawnienia. Rola właściciela bazy.
drop view if exists geo.v_traffic_daily;
create view geo.v_traffic_daily as
select ((created_at at time zone 'Asia/Bangkok')::date) as day,
       is_bot,
       bot,
       count(*)::int as views,
       count(distinct visitor)::int as visitors,
       coalesce(portal, 'nieruchomosci') as portal
  from public.page_views
 where created_at > now() - interval '120 days'
 group by 1, 2, 3, 6;

create table if not exists geo.provider_balance (
  id         bigint generated always as identity primary key,
  service    text not null,
  remaining  bigint not null,
  status     text,
  alerted    boolean not null default false,
  checked_at timestamptz not null default now()
);
create index if not exists provider_balance_service_idx on geo.provider_balance (service, checked_at desc);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant usage on schema geo to geo_app;
    grant select on geo.v_traffic_daily, geo.provider_balance to geo_app;
  end if;
  -- Robot (katalog_app, portal_app dziedziczy) zapisuje próbki salda.
  if exists (select 1 from pg_roles where rolname = 'katalog_app') then
    grant usage on schema geo to katalog_app;
    grant select, insert on geo.provider_balance to katalog_app;
  end if;
end
$$;
