-- Cover foreign-key lookups used by social, report, gift and pet relations.
create index if not exists profile_matches_user_high_idx on public.profile_matches(user_high);
create index if not exists reports_post_id_idx on public.reports(post_id);
create index if not exists reports_reported_user_id_idx on public.reports(reported_user_id);
create index if not exists stories_user_id_idx on public.stories(user_id);
create index if not exists vibe_gifts_gift_item_id_idx on public.vibe_gifts(gift_item_id);
create index if not exists vibe_pet_skin_inventory_skin_id_idx on public.vibe_pet_skin_inventory(skin_id);
create index if not exists vibe_pet_skins_species_id_idx on public.vibe_pet_skins(species_id);
create index if not exists vibe_pets_equipped_skin_id_idx on public.vibe_pets(equipped_skin_id);
create index if not exists vibe_pets_species_id_idx on public.vibe_pets(species_id);

-- Evaluate auth.uid() once per statement instead of once per story row.
drop policy if exists "Users create their own stories" on public.stories;
create policy "Users create their own stories" on public.stories
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own stories" on public.stories;
create policy "Users delete their own stories" on public.stories
  for delete to authenticated
  using ((select auth.uid()) = user_id);
