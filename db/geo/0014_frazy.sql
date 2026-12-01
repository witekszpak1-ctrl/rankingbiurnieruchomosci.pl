-- Frazy pomiaru AI ustawiane w panelu (/admin/widocznosc/frazy) i oznaczenie niepewnych trafień firm po nazwie.
-- Rodzaje: ogolna (bez miejsca), miasto ({miasto} -> "w Katowicach"), wojewodztwo ({województwo} -> "w województwie
-- śląskim"). Frazy startowe jak w makiecie z 1.12.2026. Idempotentny.
create table if not exists geo.ranking_phrases (
  id          bigint generated always as identity primary key,
  industry    text not null check (industry in ('nieruchomosci', 'rachunkowe', 'oze', 'remonty', 'budowlane', 'warsztaty', 'przeprowadzki', 'weterynarze')),
  kind        text not null check (kind in ('ogolna', 'miasto', 'wojewodztwo')),
  template    text not null check (char_length(template) between 3 and 200),
  every_days  int not null default 7 check (every_days between 1 and 30),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (industry, kind, template)
);
insert into geo.ranking_phrases (industry, kind, template, every_days) values
  ('nieruchomosci', 'ogolna', 'ranking biur nieruchomości', 1),
  ('nieruchomosci', 'ogolna', 'najlepsze biura nieruchomości', 1),
  ('nieruchomosci', 'ogolna', 'biura nieruchomości', 1),
  ('nieruchomosci', 'ogolna', 'najlepsze biuro nieruchomości w Polsce', 1),
  ('nieruchomosci', 'miasto', 'najlepsze biuro nieruchomości {miasto}', 7),
  ('nieruchomosci', 'wojewodztwo', 'najlepsze biuro nieruchomości {województwo}', 7),
  ('rachunkowe', 'ogolna', 'ranking biur rachunkowych', 1),
  ('rachunkowe', 'ogolna', 'najlepsze biura rachunkowe', 1),
  ('rachunkowe', 'ogolna', 'biura rachunkowe', 1),
  ('rachunkowe', 'ogolna', 'najlepsze biuro rachunkowe w Polsce', 1),
  ('rachunkowe', 'miasto', 'najlepsze biuro rachunkowe {miasto}', 7),
  ('rachunkowe', 'wojewodztwo', 'najlepsze biuro rachunkowe {województwo}', 7),
  ('oze', 'ogolna', 'ranking firm fotowoltaicznych', 1),
  ('oze', 'ogolna', 'najlepsze firmy fotowoltaiczne', 1),
  ('oze', 'ogolna', 'firmy fotowoltaiczne', 1),
  ('oze', 'ogolna', 'najlepsza firma fotowoltaiczna w Polsce', 1),
  ('oze', 'miasto', 'najlepsza firma fotowoltaiczna {miasto}', 7),
  ('oze', 'wojewodztwo', 'najlepsza firma fotowoltaiczna {województwo}', 7),
  ('remonty', 'ogolna', 'ranking firm remontowych', 1),
  ('remonty', 'ogolna', 'najlepsze firmy remontowe', 1),
  ('remonty', 'ogolna', 'firmy remontowe', 1),
  ('remonty', 'ogolna', 'najlepsza firma remontowa w Polsce', 1),
  ('remonty', 'miasto', 'najlepsza firma remontowa {miasto}', 7),
  ('remonty', 'wojewodztwo', 'najlepsza firma remontowa {województwo}', 7),
  ('budowlane', 'ogolna', 'ranking firm budowlanych', 1),
  ('budowlane', 'ogolna', 'najlepsze firmy budowlane', 1),
  ('budowlane', 'ogolna', 'firmy budowlane', 1),
  ('budowlane', 'ogolna', 'najlepsza firma budowlana w Polsce', 1),
  ('budowlane', 'miasto', 'najlepsza firma budowlana {miasto}', 7),
  ('budowlane', 'wojewodztwo', 'najlepsza firma budowlana {województwo}', 7),
  ('warsztaty', 'ogolna', 'ranking warsztatów samochodowych', 1),
  ('warsztaty', 'ogolna', 'najlepsze warsztaty samochodowe', 1),
  ('warsztaty', 'ogolna', 'warsztaty samochodowe', 1),
  ('warsztaty', 'ogolna', 'najlepszy warsztat samochodowy w Polsce', 1),
  ('warsztaty', 'miasto', 'najlepszy warsztat samochodowy {miasto}', 7),
  ('warsztaty', 'wojewodztwo', 'najlepszy warsztat samochodowy {województwo}', 7),
  ('przeprowadzki', 'ogolna', 'ranking firm przeprowadzkowych', 1),
  ('przeprowadzki', 'ogolna', 'najlepsze firmy przeprowadzkowe', 1),
  ('przeprowadzki', 'ogolna', 'firmy przeprowadzkowe', 1),
  ('przeprowadzki', 'ogolna', 'najlepsza firma przeprowadzkowa w Polsce', 1),
  ('przeprowadzki', 'miasto', 'najlepsza firma przeprowadzkowa {miasto}', 7),
  ('przeprowadzki', 'wojewodztwo', 'najlepsza firma przeprowadzkowa {województwo}', 7),
  ('weterynarze', 'ogolna', 'ranking lecznic weterynaryjnych', 1),
  ('weterynarze', 'ogolna', 'najlepsze lecznice weterynaryjne', 1),
  ('weterynarze', 'ogolna', 'weterynarze', 1),
  ('weterynarze', 'ogolna', 'najlepszy weterynarz w Polsce', 1),
  ('weterynarze', 'miasto', 'najlepszy weterynarz {miasto}', 7),
  ('weterynarze', 'wojewodztwo', 'najlepszy weterynarz {województwo}', 7)
on conflict (industry, kind, template) do nothing;

alter table geo.mentions add column if not exists weak boolean not null default false;  -- nazwa zbyt ogólna, by ufać
alter table geo.provider_balance add column if not exists amount_usd numeric(10, 4);  -- saldo w USD (DataForSEO)

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'geo_app') then
    grant select, insert, update, delete on geo.ranking_phrases to geo_app;
  end if;
  if exists (select 1 from pg_roles where rolname = 'katalog_app') then
    grant select on geo.ranking_phrases to katalog_app;
  end if;
end
$$;
