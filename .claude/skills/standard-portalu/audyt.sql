-- Audyt kompletności wpisów: każdy portal obok nieruchomości (wzorzec).
-- Uruchamiaj przez narzędzie Neon (projekt dark-sound-34207299, baza katalog). Tylko odczyt.
-- status: 'published' = na portalu, 'verified' = gotowe, czekają na bramkę.
with wpisy as (
  select v.slug as portal, l.status, l.brand_id
    from listings l
    join verticals v on v.id = l.vertical_id
   where l.status in ('published', 'verified')
)
select w.portal,
       w.status,
       count(*)                                                                                        as wpisy,
       count(*) filter (where exists (select 1 from descriptions d where d.brand_id = w.brand_id))    as z_opisem,
       count(*) filter (where b.image_checked_at is not null)                                         as logo_sprawdzone,
       count(*) filter (where b.logo_url is not null)                                                 as z_logo,
       count(*) filter (where b.image_url is not null)                                                as ze_zdjeciem,
       count(*) filter (where exists (select 1 from contacts c where c.brand_id = w.brand_id and c.kind = 'phone')) as z_telefonem,
       count(*) filter (where exists (select 1 from contacts c where c.brand_id = w.brand_id and c.kind = 'email')) as z_emailem,
       count(*) filter (where exists (select 1 from social_links s where s.brand_id = w.brand_id))    as z_social,
       count(*) filter (where exists (select 1 from google_places g where g.brand_id = w.brand_id))   as google_sprawdzone,
       count(*) filter (where exists (select 1 from google_places g where g.brand_id = w.brand_id and g.rating is not null)) as z_ocena_google,
       count(*) filter (where b.legal_entity_id is not null)                                          as z_podmiotem_nip
  from wpisy w
  join brands b on b.id = w.brand_id
 group by w.portal, w.status
 order by w.portal, w.status;

-- Wpisy na portalu, które nie przeszły pełnej bramki (powinno być 0 poza nieruchomościami sprzed bramki).
select v.slug as portal, count(*) as niepelne_na_portalu
  from listings l
  join verticals v on v.id = l.vertical_id
  join brands b on b.id = l.brand_id
 where l.status = 'published'
   and (b.image_checked_at is null or not exists (select 1 from google_places g where g.brand_id = l.brand_id))
 group by v.slug
 order by 2 desc;
