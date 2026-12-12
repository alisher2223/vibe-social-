-- VIBE public profile identity and visual customization fields.
alter table public.profiles
  add column if not exists profile_theme text not null default 'aurora',
  add column if not exists profile_accent text not null default '#8B72FF',
  add column if not exists profile_status text,
  add column if not exists style_tags text[] not null default '{}',
  add column if not exists profile_pet text,
  add column if not exists profile_music_now text,
  add column if not exists profile_layout text not null default 'classic';

alter table public.profiles
  drop constraint if exists profiles_profile_theme_check,
  add constraint profiles_profile_theme_check
    check (profile_theme in ('aurora','midnight','sunset','forest','mono','ocean')),
  drop constraint if exists profiles_profile_accent_check,
  add constraint profiles_profile_accent_check
    check (profile_accent in ('#8B72FF','#35C9D8','#E477C7','#F0A35E','#7DBB8A','#E8E8F0')),
  drop constraint if exists profiles_profile_layout_check,
  add constraint profiles_profile_layout_check
    check (profile_layout in ('classic','visual','minimal'));
