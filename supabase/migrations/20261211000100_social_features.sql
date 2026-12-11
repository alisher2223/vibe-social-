-- VIBE social features: secure direct chats, notifications, and media storage.
revoke all on function public.handle_new_user() from public, anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_conversation_member(target_conversation_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_conversation_member(uuid) from public, anon;
grant execute on function private.is_conversation_member(uuid) to authenticated;

drop policy if exists "Members read conversations" on public.conversations;
create policy "Members read conversations" on public.conversations
for select to authenticated using (private.is_conversation_member(id));
drop policy if exists "Authenticated users create conversations" on public.conversations;
drop policy if exists "Members read conversation membership" on public.conversation_members;
create policy "Members read conversation membership" on public.conversation_members
for select to authenticated using (private.is_conversation_member(conversation_id));
drop policy if exists "Users add themselves to conversations" on public.conversation_members;
drop policy if exists "Conversation members read messages" on public.messages;
create policy "Conversation members read messages" on public.messages
for select to authenticated using (private.is_conversation_member(conversation_id));
drop policy if exists "Conversation members send messages as themselves" on public.messages;
create policy "Conversation members send messages as themselves" on public.messages
for insert to authenticated with check ((select auth.uid()) = sender_id and private.is_conversation_member(conversation_id));

drop function if exists public.is_conversation_member(uuid);
create or replace function public.create_direct_conversation(target_user_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  new_conversation_id uuid;
begin
  if caller_id is null then raise exception 'Authentication required'; end if;
  if target_user_id is null or target_user_id = caller_id then raise exception 'Choose another user'; end if;
  if not exists (select 1 from public.profiles p where p.id = target_user_id) then raise exception 'User not found'; end if;
  select cm1.conversation_id into new_conversation_id
  from public.conversation_members cm1
  join public.conversation_members cm2 on cm2.conversation_id = cm1.conversation_id
  where cm1.user_id = caller_id and cm2.user_id = target_user_id
  group by cm1.conversation_id having count(*) = 2 limit 1;
  if new_conversation_id is not null then return new_conversation_id; end if;
  insert into public.conversations default values returning id into new_conversation_id;
  insert into public.conversation_members (conversation_id, user_id)
  values (new_conversation_id, caller_id), (new_conversation_id, target_user_id);
  return new_conversation_id;
end;
$$;
revoke all on function public.create_direct_conversation(uuid) from public, anon;
grant execute on function public.create_direct_conversation(uuid) to authenticated;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null check (type in ('follow','like','comment','message')),
  entity_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
grant select, update on public.notifications to authenticated;
drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications" on public.notifications
for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read" on public.notifications
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create or replace function private.notify_vibe_activity()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare recipient uuid; actor uuid; kind text; entity uuid;
begin
  if tg_table_name = 'follows' then
    recipient := new.following_id; actor := new.follower_id; kind := 'follow'; entity := new.follower_id;
  elsif tg_table_name = 'likes' then
    actor := new.user_id;
    select p.user_id into recipient from public.posts p where p.id = new.post_id;
    kind := 'like'; entity := new.post_id;
  elsif tg_table_name = 'comments' then
    actor := new.user_id;
    select p.user_id into recipient from public.posts p where p.id = new.post_id;
    kind := 'comment'; entity := new.post_id;
  elsif tg_table_name = 'messages' then
    actor := new.sender_id;
    insert into public.notifications(user_id, actor_id, type, entity_id)
    select cm.user_id, actor, 'message', new.conversation_id
    from public.conversation_members cm
    where cm.conversation_id = new.conversation_id and cm.user_id <> actor;
    return new;
  end if;
  if recipient is not null and recipient <> actor then
    insert into public.notifications(user_id, actor_id, type, entity_id)
    values (recipient, actor, kind, entity);
  end if;
  return new;
end;
$$;
revoke all on function private.notify_vibe_activity() from public, anon, authenticated;
drop trigger if exists vibe_follow_notification on public.follows;
create trigger vibe_follow_notification after insert on public.follows for each row execute function private.notify_vibe_activity();
drop trigger if exists vibe_like_notification on public.likes;
create trigger vibe_like_notification after insert on public.likes for each row execute function private.notify_vibe_activity();
drop trigger if exists vibe_comment_notification on public.comments;
create trigger vibe_comment_notification after insert on public.comments for each row execute function private.notify_vibe_activity();
drop trigger if exists vibe_message_notification on public.messages;
create trigger vibe_message_notification after insert on public.messages for each row execute function private.notify_vibe_activity();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vibe-media', 'vibe-media', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];
drop policy if exists "VIBE public media read" on storage.objects;
create policy "VIBE public media read" on storage.objects for select to public using (bucket_id = 'vibe-media');
drop policy if exists "VIBE users upload own media" on storage.objects;
create policy "VIBE users upload own media" on storage.objects for insert to authenticated
with check (bucket_id = 'vibe-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "VIBE users update own media" on storage.objects;
create policy "VIBE users update own media" on storage.objects for update to authenticated
using (bucket_id = 'vibe-media' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'vibe-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "VIBE users delete own media" on storage.objects;
create policy "VIBE users delete own media" on storage.objects for delete to authenticated
using (bucket_id = 'vibe-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
