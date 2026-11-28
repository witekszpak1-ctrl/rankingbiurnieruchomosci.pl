-- Szczegóły portalu w GeoTrace (apps/geo, /admin/portale/<slug>/...): te same dane co w panelu katalogu (apps/web /admin),
-- ale tylko do odczytu i z wąskim zestawem kolumn. Wymaga roli właściciela bazy (create view). Idempotentna.
-- Wymaga migracji 0005 (schemat geo) oraz tabel katalogu z db/migrations (w tym 0021 z domains.vertical_id).
--
-- Widoki w schemacie geo należą do roli, która stosuje migrację (właściciel bazy), więc wykonują się z jej prawami:
-- geo_app dostaje SELECT wyłącznie na widokach, nie na tabelach public.*. Kolumna `vertical` to slug branży (= slug portalu).
-- Wiersze z pustą branżą (domeny, przebiegi sprzed wielobranżowości) liczymy jako nieruchomości, tak jak robot
-- (`Repo.domain_scope`) i panel portalu (`apps/web/lib/admin-scope.ts`).
--
-- Czego widoki NIE zawierają (dane osobowe): imion, adresów e-mail, telefonów, treści wiadomości i zgłoszeń, NIP, REGON, KRS,
-- nazw podmiotów z rejestru, kontaktów firm. Zgłoszenia, zapytania klientów i wiadomości od firm to tylko rodzaj, status i daty
-- (oraz nazwa firmy z katalogu i miasto dla zgłoszeń przypisanych do wpisu).

-- ================================================================ firmy

-- Jeden wiersz na wpis (listing): firma w mieście i branży. Domena: najlepiej oceniona domena marki.
create or replace view geo.v_portal_firms as
select l.id as listing_id,
       v.slug as vertical,
       b.name as firm_name,
       c.name as city_name,
       c.slug as city_slug,
       l.status as listing_status,
       l.slug as listing_slug,
       l.noindex,
       l.created_at,
       l.published_at,
       d.host as domain_host,
       d.verification_status as domain_status,
       d.verification_score as domain_score,
       d.classification as domain_classification,
       d.last_checked_at,
       exists (select 1 from public.descriptions x where x.brand_id = b.id and x.status in ('validated', 'published')) as has_description,
       (select x.status from public.descriptions x where x.brand_id = b.id and x.status <> 'rejected' order by x.version desc limit 1) as description_status,
       (select count(*)::int from public.facts f where f.brand_id = b.id and f.is_current) as facts_count,
       (select count(*)::int from public.price_items p where p.brand_id = b.id and p.is_current) as prices_count,
       (select count(*)::int from public.offers o where o.brand_id = b.id and o.is_active) as offers_active,
       gp.rating as google_rating,
       gp.rating_count as google_rating_count,
       le.legal_form,
       le.entity_kind,
       le.vat_status,
       le.start_date as entity_start_date,
       greatest(l.created_at, l.published_at, b.image_checked_at, d.last_checked_at, d.offers_checked_at,
                (select max(x.created_at) from public.descriptions x where x.brand_id = b.id),
                (select max(f.created_at) from public.facts f where f.brand_id = b.id)) as updated_at
  from public.listings l
  join public.verticals v on v.id = l.vertical_id
  join public.brands b on b.id = l.brand_id
  join public.cities c on c.id = l.city_id
  left join public.legal_entities le on le.id = b.legal_entity_id
  left join public.google_places gp on gp.brand_id = b.id
  left join lateral (
    select dd.host, dd.verification_status, dd.verification_score, dd.classification, dd.last_checked_at, dd.offers_checked_at
      from public.domains dd where dd.brand_id = b.id order by dd.verification_score desc nulls last limit 1
  ) d on true;

-- Domeny firmy (karta firmy): powody weryfikacji i klasyfikacji, wynik, daty.
create or replace view geo.v_portal_firm_domains as
select l.id as listing_id,
       v.slug as vertical,
       d.host,
       d.canonical_url,
       d.classification,
       d.verification_status,
       d.verification_score,
       d.verification_reasons,
       d.classification_reasons,
       d.first_seen_at,
       d.last_checked_at
  from public.listings l
  join public.verticals v on v.id = l.vertical_id
  join public.domains d on d.brand_id = l.brand_id;

-- Zebrane informacje o firmie: tylko rodzaj i liczba (bez treści, cytatów i adresów stron).
create or replace view geo.v_portal_firm_facts as
select l.id as listing_id,
       v.slug as vertical,
       f.type as fact_type,
       count(*)::int as n,
       max(f.observed_at) as last_observed_at
  from public.listings l
  join public.verticals v on v.id = l.vertical_id
  join public.facts f on f.brand_id = l.brand_id and f.is_current
 group by l.id, v.slug, f.type;

-- ================================================================ domeny (znalezione strony i kolejka weryfikacji)

create or replace view geo.v_portal_domains as
select d.id as domain_id,
       coalesce(v.slug, 'nieruchomosci') as vertical,
       d.host,
       d.canonical_url,
       d.city_hint,
       d.first_seen_at,
       d.last_checked_at,
       d.classification,
       d.verification_status,
       d.verification_score,
       (case when jsonb_typeof(d.verification_reasons) = 'array' and jsonb_array_length(d.verification_reasons) > 0
             then d.verification_reasons else d.classification_reasons end) as reasons,
       l.id as listing_id,
       b.name as firm_name,
       l.status as listing_status,
       exists (select 1 from public.listings lp where lp.brand_id = d.brand_id and lp.status = 'published') as on_site,
       (select sq.query from public.search_results sr join public.search_queries sq on sq.id = sr.query_id
         where sr.host = d.host order by sq.created_at limit 1) as found_query
  from public.domains d
  left join public.verticals v on v.id = d.vertical_id
  left join public.brands b on b.id = d.brand_id
  left join lateral (
    select ll.id, ll.status from public.listings ll
     where ll.brand_id = d.brand_id and (d.vertical_id is null or ll.vertical_id = d.vertical_id)
     order by ll.created_at limit 1
  ) l on true;

-- ================================================================ miasta

-- Kolejka miast i postęp per branża. Nieruchomości: kolumny cities.*; pozostałe branże: vertical_cities.
create or replace view geo.v_portal_city_progress as
select 'nieruchomosci'::text as vertical,
       c.id as city_id, c.name as city_name, c.slug as city_slug,
       c.search_enabled, c.search_priority, c.last_searched_at,
       (c.deep_search or coalesce(c.search_priority, 999) <= 12) as deep,
       c.deep_requested_at,
       (select count(*)::int from public.listings l join public.verticals vv on vv.id = l.vertical_id
         where l.city_id = c.id and vv.slug = 'nieruchomosci' and l.status = 'published') as published,
       (select count(*)::int from public.listings l join public.verticals vv on vv.id = l.vertical_id
         where l.city_id = c.id and vv.slug = 'nieruchomosci' and l.status in ('candidate', 'needs_review', 'verified')) as preparing,
       (select count(*)::int from public.domains d left join public.verticals vd on vd.id = d.vertical_id
         where lower(d.city_hint) = lower(c.name) and coalesce(vd.slug, 'nieruchomosci') = 'nieruchomosci') as found
  from public.cities c
union all
select v.slug as vertical,
       c.id, c.name, c.slug,
       vc.search_enabled, vc.search_priority, vc.last_searched_at,
       (vc.deep_search or coalesce(vc.search_priority, 999) <= 12),
       vc.deep_requested_at,
       (select count(*)::int from public.listings l where l.city_id = c.id and l.vertical_id = v.id and l.status = 'published'),
       (select count(*)::int from public.listings l where l.city_id = c.id and l.vertical_id = v.id and l.status in ('candidate', 'needs_review', 'verified')),
       (select count(*)::int from public.domains d where d.vertical_id = v.id and lower(d.city_hint) = lower(c.name))
  from public.vertical_cities vc
  join public.verticals v on v.id = vc.vertical_id
  join public.cities c on c.id = vc.city_id
 where v.slug <> 'nieruchomosci';

-- ================================================================ zgłoszenia (bez danych osobowych)

-- Zapytania klientów: rodzaj, status, daty, firma i miasto. Bez imienia, e-maila, telefonu i treści.
-- Wiersz na parę (zapytanie, branża); zapytanie bez wpisu i marki (firma usunięta) liczymy jako nieruchomości.
create or replace view geo.v_portal_leads as
select le.id as lead_id, v.vertical, le.topic, le.status, le.created_at, le.handled_at,
       b.name as firm_name, l.id as listing_id, c.name as city_name
  from public.leads le
 cross join lateral (
   select vx.slug as vertical from public.listings lx join public.verticals vx on vx.id = lx.vertical_id
    where lx.id = le.listing_id or lx.brand_id = le.brand_id
    group by vx.slug
   union all
   select 'nieruchomosci' where le.listing_id is null and le.brand_id is null
 ) v
  left join public.brands b on b.id = le.brand_id
  left join public.listings l on l.id = le.listing_id
  left join public.cities c on c.id = l.city_id;

-- Zgłoszenia właścicieli: czego chce (aktualizacja, przejęcie, usunięcie), status, daty, firma i miasto.
create or replace view geo.v_portal_claims as
select oc.id as claim_id, v.vertical, oc.wants, oc.status, oc.created_at, oc.handled_at,
       b.name as firm_name, l.id as listing_id, c.name as city_name
  from public.owner_claims oc
 cross join lateral (
   select vx.slug as vertical from public.listings lx join public.verticals vx on vx.id = lx.vertical_id
    where lx.id = oc.listing_id or lx.brand_id = oc.brand_id
    group by vx.slug
   union all
   select 'nieruchomosci' where oc.listing_id is null and oc.brand_id is null
 ) v
  left join public.brands b on b.id = oc.brand_id
  left join public.listings l on l.id = oc.listing_id
  left join public.cities c on c.id = l.city_id;

-- Wiadomości od firm (formularz "dla firm"): rodzaj, status, daty. Tabela nie zna branży, więc przypisujemy po NIP firmy
-- z wpisem w branży; bez rozpoznanego NIP trafiają do nieruchomości (jak w panelu portalu). Bez e-maila, NIP i treści.
create or replace view geo.v_portal_requests as
select r.id as request_id, m.vertical, r.kind, r.status, r.created_at, r.handled_at, (m.vertical <> 'nieruchomosci' or m.matched) as matched
  from public.requests r
 cross join lateral (
   select vx.slug as vertical, true as matched
     from public.legal_entities lx
     join public.brands bx on bx.legal_entity_id = lx.id
     join public.listings ll on ll.brand_id = bx.id
     join public.verticals vx on vx.id = ll.vertical_id
    where lx.nip = r.nip
    group by vx.slug
   union all
   select 'nieruchomosci', false
    where r.nip is null or not exists (select 1 from public.legal_entities ly where ly.nip = r.nip)
 ) m;

-- ================================================================ oferty

-- Strony firm sprawdzane pod kątem ofert (zweryfikowane z wpisem na stronie albo mające oferty): liczby, bez tytułów ofert.
create or replace view geo.v_portal_offers as
select d.id as domain_id,
       coalesce(v.slug, 'nieruchomosci') as vertical,
       d.host,
       b.name as firm_name,
       l.id as listing_id,
       c.name as city_name,
       d.offers_checked_at,
       count(o.id) filter (where o.is_active)::int as active,
       count(o.id) filter (where o.is_active and o.price_amount is not null)::int as priced,
       max(o.last_seen_at) as last_seen_at
  from public.domains d
  left join public.verticals v on v.id = d.vertical_id
  join public.brands b on b.id = d.brand_id
  left join lateral (select ll.id, ll.city_id from public.listings ll where ll.brand_id = b.id
                      order by (ll.status = 'published') desc, ll.created_at desc limit 1) l on true
  left join public.cities c on c.id = l.city_id
  left join public.offers o on o.domain_id = d.id
 where (d.verification_status = 'verified'
        and exists (select 1 from public.listings x where x.brand_id = d.brand_id and x.status = 'published'))
    or exists (select 1 from public.offers y where y.domain_id = d.id)
 group by d.id, v.slug, d.host, b.name, l.id, c.name, d.offers_checked_at;

-- ================================================================ uprawnienia

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant usage on schema geo to geo_app;
    grant select on geo.v_portal_firms, geo.v_portal_firm_domains, geo.v_portal_firm_facts, geo.v_portal_domains,
                    geo.v_portal_city_progress, geo.v_portal_leads, geo.v_portal_claims, geo.v_portal_requests,
                    geo.v_portal_offers to geo_app;
  end if;
end
$$;
