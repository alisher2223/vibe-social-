create table if not exists public.group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists group_posts_group_created_idx on public.group_posts(group_id, created_at desc);
alter table public.group_posts enable row level security;
grant select, insert, delete on public.group_posts to authenticated;
drop policy if exists "Group members read posts" on public.group_posts;
create policy "Group members read posts" on public.group_posts for select to authenticated
using (exists (select 1 from public.group_members gm where gm.group_id = group_posts.group_id and gm.user_id = (select auth.uid())));
drop policy if exists "Group members publish posts" on public.group_posts;
create policy "Group members publish posts" on public.group_posts for insert to authenticated
with check ((select auth.uid()) = user_id and exists (select 1 from public.group_members gm where gm.group_id = group_posts.group_id and gm.user_id = (select auth.uid())));
drop policy if exists "Authors delete group posts" on public.group_posts;
create policy "Authors delete group posts" on public.group_posts for delete to authenticated
using ((select auth.uid()) = user_id);
create or replace function private.add_group_owner_member()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.group_members(group_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (group_id, user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.add_group_owner_member() from public, anon, authenticated;
drop trigger if exists vibe_group_owner_member on public.groups;
create trigger vibe_group_owner_member after insert on public.groups
for each row execute function private.add_group_owner_member();
insert into public.group_members(group_id, user_id, role)
select g.id, g.owner_id, 'owner' from public.groups g
on conflict (group_id, user_id) do nothing;
