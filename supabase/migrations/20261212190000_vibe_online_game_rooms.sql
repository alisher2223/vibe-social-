-- VIBE online 1v1 game rooms. Mutations are server-authoritative RPCs.
create table if not exists public.game_rooms (
 id uuid primary key default gen_random_uuid(),
 game_id text not null check (game_id in ('tic','number')),
 status text not null default 'waiting' check (status in ('waiting','playing','finished','cancelled')),
 host_id uuid not null references auth.users(id) on delete cascade,
 guest_id uuid references auth.users(id) on delete set null,
 invite_code text not null unique,
 state jsonb not null default '{}'::jsonb,
 turn_user_id uuid references auth.users(id) on delete set null,
 winner_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '24 hours'),
 constraint game_rooms_distinct_players check (guest_id is null or guest_id<>host_id)
);
create index if not exists game_rooms_host_updated_idx on public.game_rooms(host_id,updated_at desc);
create index if not exists game_rooms_guest_updated_idx on public.game_rooms(guest_id,updated_at desc);
create table if not exists public.game_room_secrets (
 room_id uuid primary key references public.game_rooms(id) on delete cascade,
 number_target integer not null check(number_target between 1 and 100)
);
alter table public.game_rooms enable row level security;
alter table public.game_room_secrets enable row level security;
revoke all on public.game_rooms from anon,authenticated;
grant select(id,game_id,status,host_id,guest_id,invite_code,state,turn_user_id,winner_id,created_at,updated_at,expires_at) on public.game_rooms to authenticated;
create policy "room participants can read game rooms" on public.game_rooms for select to authenticated
 using ((select auth.uid())=host_id or (select auth.uid())=guest_id);
revoke all on public.game_room_secrets from anon,authenticated;

create or replace function public.vibe_create_game_room(p_game_id text)
returns public.game_rooms language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_room public.game_rooms;
begin
 if v_user is null then raise exception 'Требуется войти в аккаунт'; end if;
 if p_game_id not in ('tic','number') then raise exception 'Эта игра пока не поддерживает онлайн-комнаты'; end if;
 insert into public.game_rooms(game_id,host_id,invite_code,state,turn_user_id)
 values(p_game_id,v_user,upper(substr(md5(random()::text||clock_timestamp()::text),1,8)),
 case when p_game_id='tic' then jsonb_build_object('board',jsonb_build_array('','','','','','','','',''),'turn','X','moves',0)
 else jsonb_build_object('last_guess',null,'hint',null,'guesses',0) end,v_user)
 returning * into v_room;
 if p_game_id='number' then insert into public.game_room_secrets values(v_room.id,1+floor(random()*100)::int); end if;
 return v_room;
end $$;

create or replace function public.vibe_join_game_room(p_invite_code text)
returns public.game_rooms language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_room public.game_rooms;
begin
 if v_user is null then raise exception 'Требуется войти в аккаунт'; end if;
 select * into v_room from public.game_rooms where invite_code=upper(trim(p_invite_code)) and status='waiting' and expires_at>now() for update;
 if not found then raise exception 'Комната не найдена или уже закрыта'; end if;
 if v_room.host_id=v_user then raise exception 'Нельзя войти в собственную комнату вторым игроком'; end if;
 update public.game_rooms set guest_id=v_user,status='playing',turn_user_id=host_id,updated_at=now()
 where id=v_room.id returning * into v_room;
 return v_room;
end $$;

create or replace function public.vibe_make_game_move(p_room_id uuid,p_move jsonb)
returns public.game_rooms language plpgsql security definer set search_path=public,pg_temp as $$
declare
 v_user uuid:=auth.uid(); v_room public.game_rooms; v_state jsonb; v_board text[];
 v_index int; v_symbol text; v_other uuid; v_winner boolean:=false; v_draw boolean:=false;
 v_target int; v_guess int; v_hint text;
begin
 if v_user is null then raise exception 'Требуется войти в аккаунт'; end if;
 select * into v_room from public.game_rooms where id=p_room_id for update;
 if not found or (v_user<>v_room.host_id and v_user<>v_room.guest_id) then raise exception 'Комната не найдена'; end if;
 if v_room.status<>'playing' then raise exception 'Игра сейчас не активна'; end if;
 if v_room.turn_user_id<>v_user then raise exception 'Сейчас ход другого игрока'; end if;
 v_other:=case when v_user=v_room.host_id then v_room.guest_id else v_room.host_id end;
 v_state:=v_room.state;
 if v_room.game_id='tic' then
  if jsonb_typeof(p_move->'index')<>'number' then raise exception 'Некорректный ход'; end if;
  v_index:=(p_move->>'index')::int;
  if v_index<0 or v_index>8 then raise exception 'Клетка вне поля'; end if;
  select array_agg(value order by ordinality) into v_board from jsonb_array_elements_text(v_state->'board') with ordinality;
  if coalesce(v_board[v_index+1],'')<>'' then raise exception 'Клетка уже занята'; end if;
  v_symbol:=case when v_user=v_room.host_id then 'X' else 'O' end;
  v_board[v_index+1]:=v_symbol;
  v_state:=jsonb_set(v_state,'{board}',to_jsonb(v_board),true);
  v_state:=jsonb_set(v_state,'{moves}',to_jsonb(coalesce((v_state->>'moves')::int,0)+1),true);
  v_winner:=(v_board[1]=v_symbol and v_board[2]=v_symbol and v_board[3]=v_symbol) or
   (v_board[4]=v_symbol and v_board[5]=v_symbol and v_board[6]=v_symbol) or
   (v_board[7]=v_symbol and v_board[8]=v_symbol and v_board[9]=v_symbol) or
   (v_board[1]=v_symbol and v_board[4]=v_symbol and v_board[7]=v_symbol) or
   (v_board[2]=v_symbol and v_board[5]=v_symbol and v_board[8]=v_symbol) or
   (v_board[3]=v_symbol and v_board[6]=v_symbol and v_board[9]=v_symbol) or
   (v_board[1]=v_symbol and v_board[5]=v_symbol and v_board[9]=v_symbol) or
   (v_board[3]=v_symbol and v_board[5]=v_symbol and v_board[7]=v_symbol);
  v_draw:=not v_winner and not (''=any(v_board));
  if v_winner then update public.game_rooms set state=v_state,status='finished',winner_id=v_user,turn_user_id=null,updated_at=now() where id=p_room_id returning * into v_room;
  elsif v_draw then update public.game_rooms set state=v_state,status='finished',winner_id=null,turn_user_id=null,updated_at=now() where id=p_room_id returning * into v_room;
  else update public.game_rooms set state=v_state,turn_user_id=v_other,updated_at=now() where id=p_room_id returning * into v_room; end if;
 elsif v_room.game_id='number' then
  if jsonb_typeof(p_move->'guess')<>'number' then raise exception 'Введи число от 1 до 100'; end if;
  v_guess:=(p_move->>'guess')::int;
  if v_guess<1 or v_guess>100 then raise exception 'Число должно быть от 1 до 100'; end if;
  select number_target into v_target from public.game_room_secrets where room_id=p_room_id;
  v_hint:=case when v_guess=v_target then 'correct' when v_guess<v_target then 'higher' else 'lower' end;
  v_state:=jsonb_build_object('last_guess',v_guess,'last_player',v_user,'hint',v_hint,'guesses',coalesce((v_state->>'guesses')::int,0)+1);
  if v_hint='correct' then update public.game_rooms set state=v_state,status='finished',winner_id=v_user,turn_user_id=null,updated_at=now() where id=p_room_id returning * into v_room;
  else update public.game_rooms set state=v_state,turn_user_id=v_other,updated_at=now() where id=p_room_id returning * into v_room; end if;
 else raise exception 'Неизвестная игра'; end if;
 return v_room;
end $$;

create or replace function public.vibe_leave_game_room(p_room_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_room public.game_rooms;
begin
 if v_user is null then raise exception 'Требуется войти в аккаунт'; end if;
 select * into v_room from public.game_rooms where id=p_room_id for update;
 if not found or (v_user<>v_room.host_id and v_user<>v_room.guest_id) then raise exception 'Комната не найдена'; end if;
 update public.game_rooms set status=case when status='waiting' then 'cancelled' else 'finished' end,
 winner_id=case when status='playing' and v_user=host_id then guest_id when status='playing' and v_user=guest_id then host_id else null end,
 turn_user_id=null,updated_at=now() where id=p_room_id;
end $$;

revoke all on function public.vibe_create_game_room(text) from public,anon;
revoke all on function public.vibe_join_game_room(text) from public,anon;
revoke all on function public.vibe_make_game_move(uuid,jsonb) from public,anon;
revoke all on function public.vibe_leave_game_room(uuid) from public,anon;
grant execute on function public.vibe_create_game_room(text) to authenticated;
grant execute on function public.vibe_join_game_room(text) to authenticated;
grant execute on function public.vibe_make_game_move(uuid,jsonb) to authenticated;
grant execute on function public.vibe_leave_game_room(uuid) to authenticated;
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='game_rooms') then
  alter publication supabase_realtime add table public.game_rooms;
 end if;
end $$;
