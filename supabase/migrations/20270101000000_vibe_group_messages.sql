-- VIBE community chat: realtime messages scoped to group membership.
create table if not exists public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 3000),
  created_at timestamptz not null default now()
);

create index if not exists group_messages_group_created_idx
  on public.group_messages (group_id, created_at desc);
create index if not exists group_messages_sender_id_idx
  on public.group_messages (sender_id);

alter table public.group_messages enable row level security;
grant select, insert, delete on public.group_messages to authenticated;

drop policy if exists "Group members read messages" on public.group_messages;
create policy "Group members read messages" on public.group_messages
  for select to authenticated
  using (exists (
    select 1 from public.group_members gm
    where gm.group_id = group_messages.group_id
      and gm.user_id = (select auth.uid())
  ));

drop policy if exists "Group members send messages as themselves" on public.group_messages;
create policy "Group members send messages as themselves" on public.group_messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.group_members gm
      where gm.group_id = group_messages.group_id
        and gm.user_id = (select auth.uid())
    )
  );

drop policy if exists "Authors or group owners delete messages" on public.group_messages;
create policy "Authors or group owners delete messages" on public.group_messages
  for delete to authenticated
  using (
    sender_id = (select auth.uid())
    or exists (
      select 1 from public.groups g
      where g.id = group_messages.group_id
        and g.owner_id = (select auth.uid())
    )
  );

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'group_messages'
  ) then
    alter publication supabase_realtime add table public.group_messages;
  end if;
end $$;
