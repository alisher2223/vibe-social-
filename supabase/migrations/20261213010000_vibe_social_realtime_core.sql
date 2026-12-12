-- Enable authenticated realtime updates for the core social experience.
-- RLS policies on these tables continue to determine which rows each user can receive.
alter publication supabase_realtime add table public.posts;
alter publication supabase_realtime add table public.stories;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.likes;
alter publication supabase_realtime add table public.comments;

-- DELETE/UPDATE payloads need previous row values for accurate engagement counters.
alter table public.likes replica identity full;
alter table public.comments replica identity full;
alter table public.notifications replica identity full;
