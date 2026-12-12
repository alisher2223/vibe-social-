-- User-selectable profile cover image URL.
alter table public.profiles
  add column if not exists profile_cover_url text;
