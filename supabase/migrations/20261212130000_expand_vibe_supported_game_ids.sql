-- Expand the supported game identifiers used by VIBE communities.
-- Keep this list aligned with the game catalog in src/Games.tsx and the
-- community create/filter selectors in src/App.tsx.
alter table public.groups drop constraint if exists groups_game_id_check;

alter table public.groups add constraint groups_game_id_check
check (game_id in (
  'cs2','dota2','valorant','pubg','minecraft','fortnite','gta5','roblox',
  'apex','lol','overwatch2','r6','rust','warthunder','wot','genshin',
  'pubgm','mlbb','freefire','brawlstars','codm','standoff2','clashroyale',
  'amongus','fc26','efootball','warzone','thefinals','marvelrivals',
  'rocketleague','dbd','terraria','stardew','clashofclans','hearthstone',
  'tft','mobile','other'
));
