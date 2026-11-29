-- Panel "Harmonogram": co się działo godzina po godzinie na katalogach (nowe strony firm, zapisane opisy, opublikowane
-- firmy). Idempotentny, tylko liczby i daty. Wykonuje się z prawami właściciela bazy (jak widoki 0005 i 0009), bo geo_app
-- nie czyta bezpośrednio tabeli descriptions. Branża opisu z wpisu marki (listings), puste = nieruchomości.
create or replace view geo.v_activity_hourly as
with ev as (
  select date_trunc('hour', d.first_seen_at) as hour, coalesce(v.slug, 'nieruchomosci') as slug,
         1 as new_domains, 0 as descriptions, 0 as published
    from public.domains d
    left join public.verticals v on v.id = d.vertical_id
   where d.first_seen_at > now() - interval '32 days'
  union all
  select date_trunc('hour', x.created_at),
         coalesce((select v2.slug from public.listings l join public.verticals v2 on v2.id = l.vertical_id where l.brand_id = x.brand_id limit 1), 'nieruchomosci'),
         0, 1, 0
    from public.descriptions x
   where x.created_at > now() - interval '32 days'
  union all
  select date_trunc('hour', l.published_at), v.slug, 0, 0, 1
    from public.listings l
    join public.verticals v on v.id = l.vertical_id
   where l.published_at > now() - interval '32 days'
)
select hour, slug, sum(new_domains)::int as new_domains, sum(descriptions)::int as descriptions, sum(published)::int as published
  from ev
 group by 1, 2;

-- Paczki, z których nie powstał opis: pominięte przez Claude (z jego powodem) albo odrzucone przez kontrolę.
create or replace view geo.v_skipped as
select qi.updated_at as at,
       coalesce(
         (select v2.slug from public.listings l join public.verticals v2 on v2.id = l.vertical_id where l.brand_id = qi.brand_id limit 1),
         (select v3.slug from public.domains d3 join public.verticals v3 on v3.id = d3.vertical_id where d3.id = qi.domain_id),
         'nieruchomosci') as slug,
       coalesce(b.name, d.host, '?') as firm,
       d.host,
       coalesce(qi.validator_report -> 'errors' -> 0 ->> 'code', '') as code,
       left(coalesce(qi.validator_report -> 'errors' -> 0 ->> 'message', ''), 300) as reason
  from public.queue_items qi
  left join public.brands b on b.id = qi.brand_id
  left join public.domains d on d.id = qi.domain_id
 where qi.type = 'describe' and qi.status = 'rejected' and qi.updated_at > now() - interval '32 days';

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant usage on schema geo to geo_app;
    grant select on geo.v_activity_hourly, geo.v_skipped to geo_app;
  end if;
end
$$;
