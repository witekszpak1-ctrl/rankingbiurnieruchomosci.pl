-- Widok stanu automatu opisów dla "Co się dzieje teraz" w GeoTrace (/admin i /admin/portale/<slug>).
-- Idempotentny. Tylko liczby i daty, bez danych osobowych. Wykonuje się z prawami właściciela bazy (jak widoki 0005),
-- bo geo_app nie czyta bezpośrednio tabel queue_items i descriptions. Branża wpisu kolejki: z wpisu marki (listings),
-- inaczej z domeny; puste = nieruchomości (jak w panelu portalu).

create or replace view geo.v_automat_queue as
with q as (
  select qi.status, qi.updated_at,
         coalesce(
           (select v2.slug from public.listings l join public.verticals v2 on v2.id = l.vertical_id where l.brand_id = qi.brand_id limit 1),
           (select coalesce(v3.slug, 'nieruchomosci') from public.domains d left join public.verticals v3 on v3.id = d.vertical_id where d.id = qi.domain_id),
           'nieruchomosci') as vertical
    from public.queue_items qi
   where qi.type = 'describe'
), qa as (
  select vertical,
         count(*) filter (where status = 'pending')::int as describe_pending,
         count(*) filter (where status = 'claimed')::int as describe_claimed,
         max(updated_at) filter (where status = 'done') as last_imported_at
    from q group by vertical
), da as (
  select coalesce((select v2.slug from public.listings l join public.verticals v2 on v2.id = l.vertical_id where l.brand_id = x.brand_id limit 1), 'nieruchomosci') as vertical,
         count(*)::int as described_total,
         count(*) filter (where x.created_at > now() - interval '24 hours')::int as described_24h,
         max(x.created_at) as last_described_at
    from public.descriptions x group by 1
)
select v.slug as vertical,
       coalesce(qa.describe_pending, 0) as describe_pending,
       coalesce(qa.describe_claimed, 0) as describe_claimed,
       coalesce(da.described_total, 0) as described_total,
       coalesce(da.described_24h, 0) as described_24h,
       da.last_described_at,
       qa.last_imported_at
  from public.verticals v
  left join qa on qa.vertical = v.slug
  left join da on da.vertical = v.slug;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant usage on schema geo to geo_app;
    grant select on geo.v_automat_queue to geo_app;
  end if;
end
$$;
