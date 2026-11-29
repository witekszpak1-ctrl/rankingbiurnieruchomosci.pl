-- Panel: które domeny obejmował krok "dane do opisu" i "zapis opisów" (kolumna "Domeny" w "Ostatni przebieg każdego
-- kroku"). Idempotentny. Same identyfikatory, status i daty; z prawami właściciela bazy, bo geo_app nie czyta queue_items.
create or replace view geo.v_queue_events as
select type, status, domain_id, brand_id, created_at, updated_at
  from public.queue_items
 where updated_at > now() - interval '32 days';

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant usage on schema geo to geo_app;
    grant select on geo.v_queue_events to geo_app;
  end if;
end
$$;
