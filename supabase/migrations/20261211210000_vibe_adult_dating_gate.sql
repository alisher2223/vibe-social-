alter table public.profiles
  add column if not exists dating_adult_confirmed boolean not null default false;

update public.profiles
set dating_enabled = false, dating_adult_confirmed = false
where dating_enabled is distinct from false or dating_adult_confirmed is distinct from false;

create or replace function public.enforce_adult_dating_opt_in()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.dating_enabled and not new.dating_adult_confirmed then
    raise exception 'Dating mode requires an 18+ confirmation';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_adult_dating_opt_in on public.profiles;
create trigger enforce_adult_dating_opt_in
before insert or update of dating_enabled, dating_adult_confirmed on public.profiles
for each row execute function public.enforce_adult_dating_opt_in();

create or replace function public.swipe_profile(target_user_id uuid, is_like boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  mutual boolean := false;
  low_id uuid;
  high_id uuid;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  if target_user_id is null or target_user_id = actor then raise exception 'Invalid profile'; end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = actor and p.dating_enabled = true and p.dating_adult_confirmed = true
  ) then raise exception 'Dating mode is available only to confirmed adults who opted in'; end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = target_user_id and p.dating_enabled = true and p.dating_adult_confirmed = true
  ) then raise exception 'This profile is not available for dating'; end if;
  if exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = actor and b.blocked_id = target_user_id)
       or (b.blocker_id = target_user_id and b.blocked_id = actor)
  ) then raise exception 'Interaction with this profile is unavailable'; end if;

  insert into public.profile_swipes(actor_id, target_id, liked, updated_at)
  values (actor, target_user_id, is_like, now())
  on conflict (actor_id, target_id)
  do update set liked = excluded.liked, updated_at = now();

  if is_like then
    select exists (
      select 1 from public.profile_swipes s
      where s.actor_id = target_user_id and s.target_id = actor and s.liked = true
    ) into mutual;
    if mutual then
      low_id := least(actor, target_user_id);
      high_id := greatest(actor, target_user_id);
      insert into public.profile_matches(user_low, user_high)
      values (low_id, high_id) on conflict do nothing;
    end if;
  end if;
  return mutual;
end;
$$;

revoke all on function public.swipe_profile(uuid, boolean) from public, anon;
grant execute on function public.swipe_profile(uuid, boolean) to authenticated;
