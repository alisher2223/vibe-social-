-- VIBE core schema. This migration is applied to the linked Supabase project.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 24 and username ~ '^[a-zA-Z0-9_]+$'),
  display_name text not null default 'Пользователь VIBE',
  city text, bio text, avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 5000),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_created_at_idx on public.posts (created_at desc);
create index posts_user_id_idx on public.posts (user_id, created_at desc);

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index follows_following_idx on public.follows (following_id);

create table public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index comments_post_created_idx on public.comments (post_id, created_at);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 80),
  description text,
  created_at timestamptz not null default now()
);
create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','moderator','member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 5000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index messages_conversation_created_idx on public.messages (conversation_id, created_at desc);

create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  desired_name text;
  desired_username text;
begin
  desired_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Пользователь VIBE');
  desired_username := lower(regexp_replace(coalesce(split_part(new.email, '@', 1), 'user'), '[^a-zA-Z0-9_]', '', 'g'));
  desired_username := left(desired_username, 15);
  if char_length(desired_username) < 3 then desired_username := 'user'; end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, desired_username || '_' || substr(replace(new.id::text, '-', ''), 1, 6), desired_name);
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create function public.is_conversation_member(target_conversation_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = target_conversation_id and cm.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_conversation_member(uuid) from public;
grant execute on function public.is_conversation_member(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.follows enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

create policy "Profiles visible to authenticated users" on public.profiles for select to authenticated using (true);
create policy "Users create own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "Users update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Authenticated users read posts" on public.posts for select to authenticated using (true);
create policy "Users create own posts" on public.posts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own posts" on public.posts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own posts" on public.posts for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read follows" on public.follows for select to authenticated using (true);
create policy "Users follow as themselves" on public.follows for insert to authenticated with check ((select auth.uid()) = follower_id);
create policy "Users unfollow as themselves" on public.follows for delete to authenticated using ((select auth.uid()) = follower_id);

create policy "Users read likes" on public.likes for select to authenticated using (true);
create policy "Users like as themselves" on public.likes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users remove own likes" on public.likes for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read comments" on public.comments for select to authenticated using (true);
create policy "Users create own comments" on public.comments for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users delete own comments" on public.comments for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Authenticated users read groups" on public.groups for select to authenticated using (true);
create policy "Users create groups" on public.groups for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Owners update groups" on public.groups for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Owners delete groups" on public.groups for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "Authenticated users read group members" on public.group_members for select to authenticated using (true);
create policy "Users join groups as themselves" on public.group_members for insert to authenticated with check ((select auth.uid()) = user_id and role = 'member');
create policy "Users leave groups" on public.group_members for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Members read conversations" on public.conversations for select to authenticated using (public.is_conversation_member(id));
create policy "Authenticated users create conversations" on public.conversations for insert to authenticated with check ((select auth.uid()) is not null);
create policy "Members read conversation membership" on public.conversation_members for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "Users add themselves to conversations" on public.conversation_members for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Conversation members read messages" on public.messages for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "Conversation members send messages as themselves" on public.messages for insert to authenticated with check ((select auth.uid()) = sender_id and public.is_conversation_member(conversation_id));
create policy "Senders delete own messages" on public.messages for delete to authenticated using ((select auth.uid()) = sender_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.posts, public.follows, public.likes, public.comments, public.groups, public.group_members, public.conversations, public.conversation_members, public.messages to authenticated;
