-- Restore the minimum Data API privileges required by VIBE stories.
-- RLS remains enabled and limits reads to active stories and writes/deletes to the owner.
grant select, insert, delete on table public.stories to authenticated;
