-- Cykliczny pomiar w AI (katalog geo-ranking): Bing AI Mode jako platforma, województwo przy pytaniu, numer wizytówki
-- firmy w odpowiedzi i lista naszych domen, które padły w treści odpowiedzi (linki z numerem kolejnym są w geo.citations: position, is_own_portal).
-- Idempotentny.
alter table geo.measurements drop constraint if exists measurements_platform_check;
alter table geo.measurements add constraint measurements_platform_check
  check (platform in ('chatgpt', 'gemini', 'perplexity', 'claude', 'copilot', 'google_ai_overview', 'google_ai_mode',
                      'bing_ai_mode'));
alter table geo.measurements add column if not exists own_in_text text[] not null default '{}';
alter table geo.prompts add column if not exists region text check (char_length(region) <= 40);
alter table geo.mentions add column if not exists card_position int check (card_position >= 1);
create index if not exists prompts_service_idx on geo.prompts (service, industry);
create index if not exists measurements_day_idx on geo.measurements (measured_at desc);
