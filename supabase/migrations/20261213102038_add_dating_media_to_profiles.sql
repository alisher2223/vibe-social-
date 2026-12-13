alter table public.profiles add column if not exists dating_media jsonb not null default '[]'::jsonb;
comment on column public.profiles.dating_media is 'Public dating profile media items, each containing a type (image/video) and public URL.';
