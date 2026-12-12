-- Add game-aware discovery to VIBE communities without changing existing groups.
alter table public.groups add column if not exists game_id text not null default 'other';
alter table public.groups drop constraint if exists groups_game_id_check;
alter table public.groups add constraint groups_game_id_check
  check (game_id in ('cs2','dota2','valorant','pubg','minecraft','mobile','other'));
create index if not exists groups_game_created_idx on public.groups (game_id, created_at desc);
create index if not exists groups_name_search_idx on public.groups using gin (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(description,'')));
