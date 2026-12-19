-- VIBE multiplayer lobby foundation
create table if not exists public.vibe_game_lobbies (
 id uuid primary key default gen_random_uuid(),
 host_id uuid not null references auth.users(id) on delete cascade,
 game_id text not null,
 title text not null check (char_length(title) between 3 and 70),
 description text not null default '' check (char_length(description)<=280),
 platform text not null default 'both' check (platform in ('pc','mobile','both')),
 region text not null default 'asia' check (region in ('asia','europe','america','any')),
 skill_level text not null default 'any' check (skill_level in ('beginner','casual','ranked','pro','any')),
 max_players smallint not null default 5 check (max_players between 2 and 20),
 is_public boolean not null default true,
 voice_enabled boolean not null default false,
 invite_code text not null unique default upper(substr(encode(gen_random_bytes(8),'hex'),1,8)),
 status text not null default 'waiting' check (status in ('waiting','playing','closed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.vibe_game_lobby_members (
 room_id uuid not null references public.vibe_game_lobbies(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'player' check (role in ('host','player')),
 joined_at timestamptz not null default now(),
 primary key(room_id,user_id)
);
create index if not exists vibe_game_lobbies_browse_idx on public.vibe_game_lobbies(status,is_public,created_at desc);
create index if not exists vibe_game_lobby_members_user_idx on public.vibe_game_lobby_members(user_id,joined_at desc);
alter table public.vibe_game_lobbies enable row level security;
alter table public.vibe_game_lobby_members enable row level security;
create or replace function public.vibe_is_lobby_member(p_room_id uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp
as $$ select exists(select 1 from public.vibe_game_lobby_members where room_id=p_room_id and user_id=auth.uid()); $$;
revoke all on function public.vibe_is_lobby_member(uuid) from public,anon;
grant execute on function public.vibe_is_lobby_member(uuid) to authenticated;
create or replace function public.vibe_join_lobby_by_code(p_code text)
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_user uuid := auth.uid(); v_room public.vibe_game_lobbies%rowtype;
begin
 if v_user is null then raise exception 'Войди в VIBE, чтобы присоединиться к комнате.'; end if;
 select * into v_room from public.vibe_game_lobbies where invite_code=upper(trim(p_code)) and status='waiting' for update;
 if not found then raise exception 'Комната не найдена или уже закрыта.'; end if;
 if exists(select 1 from public.vibe_game_lobby_members where room_id=v_room.id and user_id=v_user) then return v_room.id; end if;
 if (select count(*) from public.vibe_game_lobby_members where room_id=v_room.id)>=v_room.max_players then raise exception 'В комнате уже нет свободных мест.'; end if;
 insert into public.vibe_game_lobby_members(room_id,user_id,role) values(v_room.id,v_user,'player') on conflict do nothing;
 return v_room.id;
end;
$$;
revoke all on function public.vibe_join_lobby_by_code(text) from public,anon;
grant execute on function public.vibe_join_lobby_by_code(text) to authenticated;
drop policy if exists "VIBE public rooms and participants can read lobbies" on public.vibe_game_lobbies;
drop policy if exists "VIBE users create own lobbies" on public.vibe_game_lobbies;
drop policy if exists "VIBE hosts update own lobbies" on public.vibe_game_lobbies;
drop policy if exists "VIBE hosts delete own lobbies" on public.vibe_game_lobbies;
drop policy if exists "VIBE members read lobby roster" on public.vibe_game_lobby_members;
drop policy if exists "VIBE host adds self to own lobby" on public.vibe_game_lobby_members;
drop policy if exists "VIBE users leave lobby" on public.vibe_game_lobby_members;
create policy "VIBE public rooms and participants can read lobbies" on public.vibe_game_lobbies for select to authenticated using(is_public or host_id=(select auth.uid()) or public.vibe_is_lobby_member(id));
create policy "VIBE users create own lobbies" on public.vibe_game_lobbies for insert to authenticated with check(host_id=(select auth.uid()));
create policy "VIBE hosts update own lobbies" on public.vibe_game_lobbies for update to authenticated using(host_id=(select auth.uid())) with check(host_id=(select auth.uid()));
create policy "VIBE hosts delete own lobbies" on public.vibe_game_lobbies for delete to authenticated using(host_id=(select auth.uid()));
create policy "VIBE members read lobby roster" on public.vibe_game_lobby_members for select to authenticated using(exists(select 1 from public.vibe_game_lobbies l where l.id=room_id and (l.is_public or l.host_id=(select auth.uid()) or public.vibe_is_lobby_member(l.id))));
create policy "VIBE host adds self to own lobby" on public.vibe_game_lobby_members for insert to authenticated with check(user_id=(select auth.uid()) and role='host' and exists(select 1 from public.vibe_game_lobbies l where l.id=room_id and l.host_id=(select auth.uid())));
create policy "VIBE users leave lobby" on public.vibe_game_lobby_members for delete to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.vibe_game_lobbies l where l.id=room_id and l.host_id=(select auth.uid())));
grant select,insert,update,delete on public.vibe_game_lobbies to authenticated;
grant select,insert,delete on public.vibe_game_lobby_members to authenticated;

create table if not exists public.vibe_game_lobby_messages(
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.vibe_game_lobbies(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 content text not null check(char_length(trim(content)) between 1 and 1200),
 created_at timestamptz not null default now()
);
create index if not exists vibe_game_lobby_messages_room_idx on public.vibe_game_lobby_messages(room_id,created_at);
alter table public.vibe_game_lobby_messages enable row level security;
drop policy if exists "VIBE room members read team chat" on public.vibe_game_lobby_messages;
create policy "VIBE room members read team chat" on public.vibe_game_lobby_messages for select to authenticated using(public.vibe_is_lobby_member(room_id));
drop policy if exists "VIBE room members send team chat" on public.vibe_game_lobby_messages;
create policy "VIBE room members send team chat" on public.vibe_game_lobby_messages for insert to authenticated with check(user_id=(select auth.uid()) and public.vibe_is_lobby_member(room_id));
grant select,insert on public.vibe_game_lobby_messages to authenticated;

do $vibe$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='vibe_game_lobbies') then alter publication supabase_realtime add table public.vibe_game_lobbies; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='vibe_game_lobby_members') then alter publication supabase_realtime add table public.vibe_game_lobby_members; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='vibe_game_lobby_messages') then alter publication supabase_realtime add table public.vibe_game_lobby_messages; end if;
end $vibe$;
