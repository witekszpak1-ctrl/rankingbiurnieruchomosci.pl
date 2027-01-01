-- Zarządzanie portalami z AI Stats zamiast z ich paneli /admin (decyzja Witka 1.01.2027: „te portale nie musza miec swoich adminow”).
-- Te same decyzje co w apps/web/app/admin/actions.ts: firmy, domeny, miasta i prompt opisów. Rola geo_app nie dostaje zapisu do tabel
-- katalogu, tylko prawo do poniższych funkcji; każda zmiana zapisuje wpis w audit_log w tej samej transakcji.
-- Funkcje zwracają null, gdy się udało, albo powód odmowy do pokazania. Wymaga roli właściciela bazy. Idempotentna, danych nie zmienia.

-- Publikacja (publish), ukrycie (unpublish) i usunięcie z katalogu (reject) wpisu firmy.
create or replace function geo.set_firm_status(p_vertical text, p_listing uuid, p_action text, p_slug text, p_force boolean, p_actor text) returns text
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  l record;
  next_status text;
  final_slug text;
  missing text[] := '{}';
  facts int;
  min_facts int;
  n int := 1;
begin
  select x.id, x.status, x.slug, x.brand_id, x.vertical_id, x.city_id into l
    from public.listings x join public.verticals v on v.id = x.vertical_id
   where x.id = p_listing and v.slug = p_vertical for update of x;
  if not found then return 'Nie znaleziono firmy w tym portalu.'; end if;

  if p_action in ('unpublish', 'reject') then
    next_status := case p_action when 'unpublish' then 'verified' else 'rejected' end;
    update public.listings set status = next_status, noindex = true where id = l.id;
    insert into public.audit_log (actor, action, entity_type, entity_id, before, after)
    values (p_actor, 'listing.' || p_action, 'listing', l.id::text, jsonb_build_object('status', l.status), jsonb_build_object('status', next_status));
    return null;
  elsif p_action <> 'publish' or p_action is null then
    return 'Nieznana akcja.';
  end if;

  if l.status in ('rejected', 'removed') then return 'Firma odrzucona albo usunięta nie może zostać opublikowana.'; end if;
  if not exists (select 1 from public.domains d where d.brand_id = l.brand_id and d.verification_status in ('verified', 'needs_review')) then
    missing := missing || 'strona firmy nie jest potwierdzona'::text;
  end if;
  if not exists (select 1 from public.descriptions x where x.brand_id = l.brand_id and x.status in ('validated', 'published')) then
    missing := missing || 'nie ma gotowego opisu'::text;
  end if;
  select count(*) into facts from public.facts f where f.brand_id = l.brand_id and f.is_current;
  select case when jsonb_typeof(s.value) = 'number' then (s.value #>> '{}')::numeric::int end into min_facts from public.settings s where s.key = 'publish_min_facts';
  min_facts := coalesce(min_facts, 6);
  if facts < min_facts then missing := missing || format('za mało informacji (%s z %s)', facts, min_facts); end if;
  if cardinality(missing) > 0 and not coalesce(p_force, false) then return 'Brakuje: ' || array_to_string(missing, ', ') || '.'; end if;

  final_slug := l.slug;
  if final_slug is null then
    if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then return 'Niepoprawny adres firmy.'; end if;
    final_slug := p_slug;
    while exists (select 1 from public.listings o where o.vertical_id = l.vertical_id and o.city_id = l.city_id and o.slug = final_slug) loop
      n := n + 1;
      final_slug := p_slug || '-' || n;
    end loop;
  end if;
  update public.listings set status = 'published', slug = final_slug, noindex = false, published_at = coalesce(published_at, now()) where id = l.id;
  -- Jak w panelu portalu: najnowszy nieodrzucony opis przechodzi z „sprawdzony” na „opublikowany”.
  update public.descriptions set status = 'published'
   where status = 'validated' and id = (select x.id from public.descriptions x where x.brand_id = l.brand_id and x.status <> 'rejected' order by x.version desc limit 1);
  insert into public.audit_log (actor, action, entity_type, entity_id, before, after)
  values (p_actor, 'listing.publish', 'listing', l.id::text, jsonb_build_object('status', l.status, 'slug', l.slug),
          jsonb_build_object('status', 'published', 'slug', final_slug, 'forced', cardinality(missing) > 0, 'gate', to_jsonb(missing)));
  return null;
end
$$;

-- Kolejka weryfikacji: zatwierdzenie albo odrzucenie domeny razem z jej wpisami. Pusta branża domeny to nieruchomości.
create or replace function geo.set_domain_decision(p_vertical text, p_domain uuid, p_approve boolean, p_actor text) returns text
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  d record;
  next_status text := case when p_approve then 'verified' else 'rejected' end;
begin
  select x.id, x.verification_status, x.brand_id into d
    from public.domains x left join public.verticals v on v.id = x.vertical_id
   where x.id = p_domain and coalesce(v.slug, 'nieruchomosci') = p_vertical for update of x;
  if not found then return 'Nie znaleziono domeny w tym portalu.'; end if;
  if d.verification_status not in ('needs_review', 'probable') then return 'Ta domena nie czeka już na decyzję.'; end if;
  update public.domains set verification_status = next_status,
         verification_reasons = verification_reasons || to_jsonb(format('Decyzja ręczna (%s): %s', case when p_approve then 'zatwierdzenie' else 'odrzucenie' end, p_actor))
   where id = d.id;
  if d.brand_id is not null then
    update public.listings set status = next_status
     where brand_id = d.brand_id and (status in ('needs_review', 'candidate') or (not p_approve and status = 'verified'));
  end if;
  insert into public.audit_log (actor, action, entity_type, entity_id, before, after)
  values (p_actor, case when p_approve then 'domain.approve' else 'domain.reject' end, 'domain', d.id::text,
          jsonb_build_object('status', d.verification_status), jsonb_build_object('status', next_status));
  return null;
end
$$;

-- Kolejka miast robota: enable, disable, next (jako następne), deep (dokładnie, po dzielnicach). Nieruchomości w cities, reszta w vertical_cities.
create or replace function geo.set_city_queue(p_vertical text, p_city uuid, p_action text, p_actor text) returns text
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  vid uuid;
begin
  if p_action is null or p_action not in ('enable', 'disable', 'next', 'deep') then return 'Nieznana akcja.'; end if;
  select id into vid from public.verticals where slug = p_vertical;
  if vid is null then return 'Nie znaleziono portalu.'; end if;
  if p_vertical = 'nieruchomosci' then
    update public.cities set
      search_enabled = p_action <> 'disable',
      search_priority = case when p_action = 'next' then (select coalesce(min(search_priority), 1) - 1 from public.cities) else search_priority end,
      deep_search = deep_search or p_action = 'deep',
      deep_requested_at = case when p_action = 'deep' then now() else deep_requested_at end
     where id = p_city;
  else
    update public.vertical_cities set
      search_enabled = p_action <> 'disable',
      search_priority = case when p_action = 'next' then (select coalesce(min(search_priority), 1) - 1 from public.vertical_cities where vertical_id = vid) else search_priority end,
      deep_search = deep_search or p_action = 'deep',
      deep_requested_at = case when p_action = 'deep' then now() else deep_requested_at end
     where vertical_id = vid and city_id = p_city;
  end if;
  if not found then return 'Nie znaleziono miasta w tym portalu.'; end if;
  insert into public.audit_log (actor, action, entity_type, entity_id, after)
  values (p_actor, 'city.' || p_action, 'city', p_city::text, jsonb_build_object('portal', p_vertical));
  return null;
end
$$;

-- Nowe miasto na liście portalu, na końcu kolejki. Gdy już jest, włącza jego szukanie.
create or replace function geo.add_city(p_vertical text, p_name text, p_slug text, p_actor text) returns text
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  vid uuid;
  cid uuid;
begin
  if p_name is null or char_length(p_name) not between 2 and 60 or p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then return 'Podaj nazwę miasta.'; end if;
  select id into vid from public.verticals where slug = p_vertical;
  if vid is null then return 'Nie znaleziono portalu.'; end if;
  if p_vertical = 'nieruchomosci' then
    insert into public.cities (name, slug, search_enabled, search_priority)
    values (p_name, p_slug, true, (select coalesce(max(search_priority), 0) + 1 from public.cities))
    on conflict (slug) do update set search_enabled = true returning id into cid;
  else
    insert into public.cities (name, slug) values (p_name, p_slug) on conflict (slug) do update set name = public.cities.name returning id into cid;
    insert into public.vertical_cities (vertical_id, city_id, search_enabled, search_priority)
    values (vid, cid, true, (select coalesce(max(search_priority), 0) + 1 from public.vertical_cities where vertical_id = vid))
    on conflict (vertical_id, city_id) do update set search_enabled = true;
  end if;
  insert into public.audit_log (actor, action, entity_type, entity_id, after)
  values (p_actor, 'city.add', 'city', cid::text, jsonb_build_object('name', p_name, 'portal', p_vertical));
  return null;
end
$$;

-- Prompt opisów firm, wspólny dla wszystkich portali. Pusty tekst przywraca wersję domyślną.
create or replace view geo.v_describe_prompt as
select (select value ->> 'text' from public.settings where key = 'describe_prompt') as text,
       (select value ->> 'text' from public.settings where key = 'describe_prompt_default') as default_text,
       (select updated_at from public.settings where key = 'describe_prompt') as updated_at,
       (select value ->> 'updated_by' from public.settings where key = 'describe_prompt') as updated_by;

create or replace function geo.set_describe_prompt(p_text text, p_actor text) returns text
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  body text := p_text;
begin
  if body is null then select value ->> 'text' into body from public.settings where key = 'describe_prompt_default'; end if;
  if body is null then return 'Brak wersji domyślnej.'; end if;
  if char_length(body) not between 200 and 20000 then return 'Prompt musi mieć od 200 do 20 000 znaków.'; end if;
  insert into public.settings (key, value, updated_at) values ('describe_prompt', jsonb_build_object('text', body, 'updated_by', p_actor), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
  insert into public.audit_log (actor, action, entity_type, entity_id, after)
  values (p_actor, case when p_text is null then 'prompt.reset' else 'prompt.update' end, 'settings', 'describe_prompt', jsonb_build_object('length', char_length(body)));
  return null;
end
$$;

-- Historia zmian: kto, co i kiedy. Bez kolumn before i after, bo mogą mieć dane ze zgłoszeń.
create or replace view geo.v_audit_log as
select a.id, a.at, a.actor, a.action, a.entity_type, a.entity_id,
       case a.entity_type
         when 'listing' then (select b.name from public.listings l join public.brands b on b.id = l.brand_id where l.id::text = a.entity_id)
         when 'domain' then (select d.host from public.domains d where d.id::text = a.entity_id)
         when 'city' then (select c.name from public.cities c where c.id::text = a.entity_id)
       end as entity_name
  from public.audit_log a;

revoke all on function geo.set_firm_status(text, uuid, text, text, boolean, text) from public;
revoke all on function geo.set_domain_decision(text, uuid, boolean, text) from public;
revoke all on function geo.set_city_queue(text, uuid, text, text) from public;
revoke all on function geo.add_city(text, text, text, text) from public;
revoke all on function geo.set_describe_prompt(text, text) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant execute on function geo.set_firm_status(text, uuid, text, text, boolean, text) to geo_app;
    grant execute on function geo.set_domain_decision(text, uuid, boolean, text) to geo_app;
    grant execute on function geo.set_city_queue(text, uuid, text, text) to geo_app;
    grant execute on function geo.add_city(text, text, text, text) to geo_app;
    grant execute on function geo.set_describe_prompt(text, text) to geo_app;
    grant select on geo.v_describe_prompt, geo.v_audit_log to geo_app;
  end if;
end
$$;
