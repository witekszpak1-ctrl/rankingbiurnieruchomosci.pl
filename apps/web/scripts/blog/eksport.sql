-- Dane do wpisów bloga portali (tylko odczyt, tylko publiczne pola opublikowanych wpisów; bez telefonów i e-maili).
-- Jedna firma = jeden wiersz (główny wpis, jak listAllPublished w lib/catalog.ts). Kliniki (estetyka) są jeszcze ukryte,
-- więc wychodzą bez nazwy, adresu strony i slugu.
\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on
begin transaction read only;
select json_build_object(
  'v', v.slug,
  'n', case when v.slug = 'estetyka' then null else b.name end,
  's', case when v.slug = 'estetyka' then null else l.slug end,
  'c', c.name, 'cs', c.slug,
  'm', case when v.slug = 'estetyka' then null else (select json_agg(distinct c2.slug) from listings l2 join cities c2 on c2.id = l2.city_id
        where l2.brand_id = b.id and l2.vertical_id = l.vertical_id and l2.status = 'published') end,
  'd', le.start_date, 'rej', b.legal_entity_id is not null, 'f', le.legal_form,
  'w', (select round(max(d.verification_score)::numeric, 1) from domains d where d.brand_id = b.id),
  'r', g.rating, 'k', g.rating_count,
  'u', (select json_agg(distinct f.value #>> '{}') from facts f where f.brand_id = b.id and f.type = 'service' and f.is_current),
  't', case when bd.reachable then (select json_agg(x ->> 'key') from jsonb_array_elements(bd.features) x) end,
  'odcz', coalesce(bd.reachable, false),
  'pu', case when v.slug = 'estetyka' then (bd.price_url is not null)::text else bd.price_url end,
  'pr', bd.price_rows,
  'pi', (select json_agg(json_build_array(p.service, p.unit, p.amount_min, p.amount_max, p.tax_mode, p.observed_at::date))
         from price_items p where p.brand_id = b.id and p.is_current),
  'of', (select count(*) from offers o where o.brand_id = b.id and o.is_active and o.last_seen_at > now() - interval '14 days')
)
from listings l
join verticals v on v.id = l.vertical_id
join brands b on b.id = l.brand_id
join cities c on c.id = l.city_id
left join legal_entities le on le.id = b.legal_entity_id
left join google_places g on g.brand_id = b.id and g.status = 'ok'
left join brand_details bd on bd.brand_id = b.id and bd.vertical_id = l.vertical_id
where (l.status = 'published' or v.slug = 'estetyka')
  and l.id = (select l1.id from listings l1 where l1.brand_id = l.brand_id and l1.vertical_id = l.vertical_id
              and (l1.status = 'published' and l1.slug is not null or v.slug = 'estetyka')
              order by l1.published_at nulls last, l1.created_at limit 1);
rollback;
