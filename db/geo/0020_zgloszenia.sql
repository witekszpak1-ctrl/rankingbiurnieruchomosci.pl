-- Jedna skrzynka zgłoszeń ze wszystkich portali w AI Stats (/admin/zgloszenia): zgłoszenia właścicieli (owner_claims),
-- wiadomości z formularza "dla firm" (requests) i zapytania klientów (leads). Decyzja Witka 31.12.2026: wszystko ma trafiać
-- do aistats.pl. Wymaga roli właściciela bazy i migracji katalogu 0026 (requests.portal). Idempotentna.
--
-- UWAGA, dane osobowe: w odróżnieniu od widoków z 0007 ten widok ma imię, e-mail, telefon i treść. Czyta go tylko strona
-- /admin/zgloszenia po requireAdmin. geo_app dostaje select na widoku, a zmianę statusu robi wyłącznie funkcją niżej.

create or replace view geo.v_zgloszenia as
with s as (
  select 'claims'::text as source, oc.id, oc.listing_id, oc.brand_id, null::text as portal_hint, oc.wants as kind, oc.status,
         oc.name, oc.role, oc.email, oc.phone, oc.nip, oc.message, oc.created_at, oc.handled_at, oc.handled_by
    from public.owner_claims oc
  union all
  select 'requests', r.id, null, null, r.portal, r.kind, r.status,
         null, null, r.requester_email, null, r.nip, r.message, r.created_at, r.handled_at, r.handled_by
    from public.requests r
  union all
  select 'leads', le.id, le.listing_id, le.brand_id, null, le.topic, le.status,
         le.name, null, le.email, le.phone, null, le.message, le.created_at, le.handled_at, le.handled_by
    from public.leads le
)
select s.source, s.id, coalesce(s.portal_hint, f.vertical) as portal, s.kind, s.status, s.name, s.role, s.email, s.phone, s.nip,
       s.message, s.created_at, s.handled_at, s.handled_by,
       f.firm_name, f.listing_id, f.city_name, f.path as firm_path, f.registry_nip
  from s
  -- Jeden wiersz na zgłoszenie: najpierw wskazany wpis, potem wpis marki, na końcu firma o tym samym NIP.
  left join lateral (
    select v.slug as vertical, b.name as firm_name, l.id as listing_id, c.name as city_name, e.nip as registry_nip,
           case when l.status = 'published' then '/' || c.slug || '/' || l.slug end as path
      from public.listings l
      join public.verticals v on v.id = l.vertical_id
      join public.brands b on b.id = l.brand_id
      join public.cities c on c.id = l.city_id
      left join public.legal_entities e on e.id = b.legal_entity_id
     where l.id = s.listing_id or l.brand_id = s.brand_id or (s.source = 'requests' and e.nip = s.nip)
     order by (l.id = s.listing_id) desc nulls last, (v.slug = s.portal_hint) desc nulls last, (l.status = 'published') desc, l.created_at
     limit 1
  ) f on true;

-- Zmiana statusu z panelu AI Stats, z wpisem w historii zmian. Zwraca false, gdy zgłoszenia nie ma.
create or replace function geo.set_zgloszenie_status(p_source text, p_id uuid, p_status text, p_actor text) returns boolean
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  t text := case p_source when 'claims' then 'owner_claims' when 'requests' then 'requests' when 'leads' then 'leads' end;
  old text;
begin
  if t is null then raise exception 'nieznany rodzaj zgłoszenia'; end if;
  execute format('select status from public.%I where id = $1 for update', t) into old using p_id;
  if old is null then return false; end if;
  execute format('update public.%I set status = $2, handled_by = case when $2 = ''new'' then null else $3 end,
                         handled_at = case when $2 = ''new'' then null else now() end where id = $1', t)
    using p_id, p_status, p_actor;
  insert into public.audit_log (actor, action, entity_type, entity_id, before, after)
  values (p_actor, 'zgloszenie.' || p_status, rtrim(t, 's'), p_id::text, jsonb_build_object('status', old), jsonb_build_object('status', p_status));
  return true;
end
$$;
revoke all on function geo.set_zgloszenie_status(text, uuid, text, text) from public;

-- O czym poszedł już e-mail (bez danych osobowych). Wiersz blokuje drugą wysyłkę, także przy dwóch kopiach aplikacji.
create table if not exists geo.zgloszenia_mail (
  source      text not null check (source in ('claims', 'requests', 'leads')),
  id          uuid not null,
  notified_at timestamptz not null default now(),
  primary key (source, id)
);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant select on geo.v_zgloszenia to geo_app;
    grant select, insert, delete on geo.zgloszenia_mail to geo_app;
    grant execute on function geo.set_zgloszenie_status(text, uuid, text, text) to geo_app;
  end if;
end
$$;
