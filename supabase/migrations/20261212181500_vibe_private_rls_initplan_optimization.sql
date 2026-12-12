-- Keep private profile and gift row checks equivalent while evaluating auth.uid() once per statement.
drop policy if exists "Users can insert own private profile" on public.profile_private;
create policy "Users can insert own private profile" on public.profile_private
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own private profile" on public.profile_private;
create policy "Users can update own private profile" on public.profile_private
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can view own private profile" on public.profile_private;
create policy "Users can view own private profile" on public.profile_private
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can view gifts they sent or received" on public.vibe_gifts;
create policy "Users can view gifts they sent or received" on public.vibe_gifts
  for select to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));
