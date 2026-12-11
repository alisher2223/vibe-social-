-- VIBE Store catalog foundation. Read-only catalog; purchase and wallet flows are intentionally separate.
create table if not exists public.vibe_store_items (
  id text primary key,
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 240),
  category text not null check (category in ('gift', 'pet', 'style')),
  price_coins integer not null check (price_coins > 0),
  icon_emoji text not null default '✨',
  rarity text not null default 'common' check (rarity in ('common', 'rare', 'epic', 'legendary')),
  active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);
create index if not exists vibe_store_items_active_category_sort_idx
  on public.vibe_store_items(category, sort_order, id)
  where active = true;
alter table public.vibe_store_items enable row level security;
drop policy if exists "Anyone can view active VIBE store items" on public.vibe_store_items;
create policy "Anyone can view active VIBE store items"
  on public.vibe_store_items for select to anon, authenticated using (active = true);
revoke all on public.vibe_store_items from anon, authenticated;
grant select on public.vibe_store_items to anon, authenticated;
insert into public.vibe_store_items
  (id, name, description, category, price_coins, icon_emoji, rarity, sort_order)
values
  ('gift-heart', 'Тёплое сердце', 'Небольшой знак внимания для близкого человека.', 'gift', 15, '💜', 'common', 10),
  ('gift-rose', 'Роза', 'Классический подарок, который говорит сам за себя.', 'gift', 25, '🌹', 'common', 20),
  ('gift-star', 'Звезда', 'Отправь яркий знак поддержки.', 'gift', 40, '⭐', 'rare', 30),
  ('gift-crown', 'Корона', 'Подарок для особенного момента.', 'gift', 120, '👑', 'epic', 40),
  ('gift-galaxy', 'Галактика', 'Большой космический подарок.', 'gift', 250, '🌌', 'legendary', 50),
  ('pet-cat', 'Котёнок', 'Твой первый виртуальный питомец.', 'pet', 180, '🐱', 'rare', 110),
  ('pet-panda', 'Панда', 'Спокойный и дружелюбный спутник.', 'pet', 220, '🐼', 'epic', 120),
  ('pet-fox', 'Лисёнок', 'Любопытный питомец с ярким характером.', 'pet', 260, '🦊', 'epic', 130),
  ('pet-rabbit', 'Кролик', 'Милый пушистый друг.', 'pet', 160, '🐰', 'rare', 140),
  ('style-neon', 'Неоновый профиль', 'Яркое оформление страницы.', 'style', 90, '💠', 'rare', 210),
  ('style-night', 'Ночная тема', 'Тёмное оформление с фиолетовым акцентом.', 'style', 110, '🌙', 'epic', 220),
  ('style-flame', 'Огненный стиль', 'Выдели свою страницу особым оформлением.', 'style', 150, '🔥', 'epic', 230)
on conflict (id) do update set
  name = excluded.name, description = excluded.description, category = excluded.category,
  price_coins = excluded.price_coins, icon_emoji = excluded.icon_emoji,
  rarity = excluded.rarity, sort_order = excluded.sort_order;
