create table if not exists public.saved_posts (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists saved_posts_user_created_idx on public.saved_posts(user_id, created_at desc);
alter table public.saved_posts enable row level security;
drop policy if exists "Users read own saved posts" on public.saved_posts;
create policy "Users read own saved posts" on public.saved_posts
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users save own posts" on public.saved_posts;
create policy "Users save own posts" on public.saved_posts
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users unsave own posts" on public.saved_posts;
create policy "Users unsave own posts" on public.saved_posts
  for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.saved_posts to authenticated;
