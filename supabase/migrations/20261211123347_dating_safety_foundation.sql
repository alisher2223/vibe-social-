-- VIBE dating and user-safety foundation
-- Applied to Supabase project cfrzfbefoaqynmmonrme on 2026-12-11.

alter table public.profiles
  add column if not exists dating_enabled boolean not null default false,
  add column if not exists interests text[] not null default '{}'::text[];

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_no_self check (blocker_id <> blocked_id)
);
create index if not exists user_blocks_blocked_id_idx on public.user_blocks(blocked_id);

create table if not exists public.profile_swipes (
  actor_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (actor_id, target_id),
  constraint profile_swipes_no_self check (actor_id <> target_id)
);
create index if not exists profile_swipes_target_liked_idx
  on public.profile_swipes(target_id, actor_id) where liked = true;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete set null,
  post_id uuid references public.posts(id) on delete set null,
  reason text not null check (reason in ('spam','harassment','hate','impersonation','inappropriate','scam','other')),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','rejected')),
  created_at timestamptz not null default now(),
  constraint reports_has_target check (reported_user_id is not null or post_id is not null)
);
create index if not exists reports_status_created_idx on public.reports(status, created_at desc);
create index if not exists reports_reporter_created_idx on public.reports(reporter_id, created_at desc);

alter table public.user_blocks enable row level security;
alter table public.profile_swipes enable row level security;
alter table public.reports enable row level security;

create policy "Users read their own blocks" on public.user_blocks
  for select to authenticated using ((select auth.uid()) = blocker_id);
create policy "Users block others as themselves" on public.user_blocks
  for insert to authenticated with check ((select auth.uid()) = blocker_id);
create policy "Users unblock their own blocks" on public.user_blocks
  for delete to authenticated using ((select auth.uid()) = blocker_id);

create policy "Users read their own swipes" on public.profile_swipes
  for select to authenticated using ((select auth.uid()) = actor_id);
create policy "Users create their own swipes" on public.profile_swipes
  for insert to authenticated with check ((select auth.uid()) = actor_id);
create policy "Users update their own swipes" on public.profile_swipes
  for update to authenticated using ((select auth.uid()) = actor_id)
  with check ((select auth.uid()) = actor_id);

create policy "Users read their own reports" on public.reports
  for select to authenticated using ((select auth.uid()) = reporter_id);
create policy "Users submit reports as themselves" on public.reports
  for insert to authenticated with check ((select auth.uid()) = reporter_id);

grant select, insert, delete on public.user_blocks to authenticated;
grant select, insert, update on public.profile_swipes to authenticated;
grant select, insert on public.reports to authenticated;
