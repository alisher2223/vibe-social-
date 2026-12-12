do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'group_posts'
  ) then
    alter publication supabase_realtime add table public.group_posts;
  end if;
end $$;