-- Prevent invalid self-interactions and empty reports at the database boundary.
alter table public.follows
  drop constraint if exists follows_no_self_follow;
alter table public.follows
  add constraint follows_no_self_follow
  check (follower_id <> following_id);

alter table public.profile_swipes
  drop constraint if exists profile_swipes_no_self_swipe;
alter table public.profile_swipes
  add constraint profile_swipes_no_self_swipe
  check (actor_id <> target_id);

alter table public.reports
  drop constraint if exists reports_target_required;
alter table public.reports
  add constraint reports_target_required
  check (reported_user_id is not null or post_id is not null);
