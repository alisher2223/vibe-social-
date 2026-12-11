drop policy if exists "Users read their own blocks" on public.user_blocks;
create policy "Users read blocks involving themselves"
  on public.user_blocks for select to authenticated
  using ((select auth.uid()) = blocker_id or (select auth.uid()) = blocked_id);
