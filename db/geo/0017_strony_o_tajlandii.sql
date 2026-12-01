-- Nasze strony o Tajlandii w badaniu fraz i tematach na bloga (bez pomiaru AI): frazy witek, magnolia, prime-us i
-- prime-th; tematy witek, magnolia i prime (USA i Tajlandia razem). Panel: apps/geo/lib/own-sites.ts. Idempotentny.
alter table geo.keywords drop constraint if exists keywords_industry_check;
alter table geo.keywords add constraint keywords_industry_check check (industry in
  ('nieruchomosci', 'rachunkowe', 'oze', 'remonty', 'budowlane', 'warsztaty', 'przeprowadzki', 'weterynarze',
   'witek', 'magnolia', 'prime-us', 'prime-th'));

alter table geo.blog_topics drop constraint if exists blog_topics_industry_check;
alter table geo.blog_topics add constraint blog_topics_industry_check check (industry in
  ('nieruchomosci', 'rachunkowe', 'oze', 'remonty', 'budowlane', 'warsztaty', 'przeprowadzki', 'weterynarze',
   'witek', 'magnolia', 'prime'));
