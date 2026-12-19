alter table public.vibe_game_lobbies
  add column if not exists cover_url text;

alter table public.vibe_game_lobbies
  drop constraint if exists vibe_game_lobbies_cover_url_length;

alter table public.vibe_game_lobbies
  add constraint vibe_game_lobbies_cover_url_length
  check (cover_url is null or char_length(cover_url) <= 2048);
