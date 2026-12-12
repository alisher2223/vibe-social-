create table if not exists public.vibe_pet_homes (
 id text primary key, name text not null, description text not null default '', emoji text not null,
 price_coins integer not null default 0 check(price_coins>=0), rarity text not null default 'common',
 active boolean not null default true, sort_order integer not null default 0
);
create table if not exists public.vibe_pet_home_inventory (
 user_id uuid not null references auth.users(id) on delete cascade,
 home_id text not null references public.vibe_pet_homes(id) on delete cascade,
 purchased_at timestamptz not null default now(), primary key(user_id,home_id)
);
alter table public.vibe_pets add column if not exists equipped_home_id text references public.vibe_pet_homes(id);
alter table public.vibe_pet_homes enable row level security;
alter table public.vibe_pet_home_inventory enable row level security;
drop policy if exists "Pet homes are readable" on public.vibe_pet_homes;
create policy "Pet homes are readable" on public.vibe_pet_homes for select to authenticated using(active=true);
drop policy if exists "Users read own pet homes" on public.vibe_pet_home_inventory;
create policy "Users read own pet homes" on public.vibe_pet_home_inventory for select to authenticated using(user_id=auth.uid());
grant select on public.vibe_pet_homes,public.vibe_pet_home_inventory to authenticated;
insert into public.vibe_pet_species(id,name,emoji,description,personality_pool,growth_days,active,sort_order) values
('cat','Котик','🐱','Ласковый мурлыка, любит уют и внимание.',array['Ласковый и нежный','Любопытный исследователь','Немного соня'],14,true,1),
('panda','Панда','🐼','Добрый любитель бамбука и объятий.',array['Спокойный и добрый','Весёлый сладкоежка'],18,true,2),
('koala','Коала','🐨','Милый соня, который обожает эвкалипт.',array['Мечтательный соня','Тихий и ласковый'],18,true,3),
('capybara','Капибара','🦫','Самый спокойный друг в мире.',array['Максимально спокойный','Дружелюбный философ'],20,true,4),
('snow_leopard','Снежный барс','🐆','Редкий горный красавец с храбрым сердцем.',array['Смелый и гордый','Верный защитник'],22,true,5),
('dog','Щенок','🐶','Энергичный друг, который всегда рад тебе.',array['Преданный и активный','Весёлый непоседа'],14,true,6),
('fox','Лисёнок','🦊','Хитрый красавец с пушистым хвостом.',array['Хитрый и игривый','Любит приключения'],16,true,7),
('rabbit','Кролик','🐰','Нежный ушастик, обожает морковку.',array['Пугливый, но ласковый','Шустрый и милый'],12,true,8),
('red_panda','Красная панда','🦊','Редкий пушистик с ярким характером.',array['Любопытный и дружелюбный','Сонный обнимашка'],19,true,9),
('penguin','Пингвин','🐧','Забавный полярный малыш.',array['Смешной и общительный','Любит холод и игры'],17,true,10),
('otter','Выдра','🦦','Игривая водная непоседа.',array['Игривый и ловкий','Обожает компанию'],16,true,11),
('hamster','Хомячок','🐹','Крошечный комочек счастья.',array['Запасливый и милый','Очень любопытный'],10,true,12),
('hedgehog','Ёжик','🦔','Маленький колючий романтик.',array['Осторожный и добрый','Любит ночные прогулки'],15,true,13),
('deer','Оленёнок','🦌','Грациозный лесной малыш.',array['Тихий и нежный','Гордый и добрый'],20,true,14),
('owl','Совёнок','🦉','Мудрый ночной друг.',array['Наблюдательный мудрец','Любит ночные игры'],18,true,15),
('dragon','Дракончик','🐉','Магический друг с огненным характером.',array['Храбрый и волшебный','Любопытный фантазёр'],24,true,16),
('unicorn','Единорог','🦄','Сказочный друг, сияющий радостью.',array['Мечтательный и нежный','Радужный оптимист'],24,true,17),
('wolf','Волчонок','🐺','Верный и смелый спутник.',array['Смелый и преданный','Независимый исследователь'],21,true,18),
('frog','Лягушонок','🐸','Забавный прыгун, обожает пруды.',array['Весёлый прыгун','Спокойный любитель дождя'],13,true,19),
('turtle','Черепашка','🐢','Мудрый друг, который никуда не спешит.',array['Медленный философ','Добрый и терпеливый'],25,true,20)
on conflict(id) do update set name=excluded.name,emoji=excluded.emoji,description=excluded.description,personality_pool=excluded.personality_pool,growth_days=excluded.growth_days,active=true,sort_order=excluded.sort_order;
insert into public.vibe_pet_homes(id,name,description,emoji,price_coins,rarity,active,sort_order) values
('starter_nest','Уютное гнёздышко','Тёплый первый домик с мягкой лежанкой.','🪺',0,'common',true,1),
('lavender_house','Лавандовый домик','Нежный домик с цветами и гирляндами.','🏡',250,'rare',true,2),
('cloud_castle','Замок облаков','Воздушный замок с пушистыми облаками.','☁️',650,'epic',true,3),
('moon_pod','Лунная капсула','Футуристичный дом под звёздным небом.','🌙',900,'epic',true,4),
('mushroom_home','Грибной домик','Сказочный домик в волшебном лесу.','🍄',1100,'epic',true,5),
('crystal_palace','Кристальный дворец','Легендарный сияющий дворец.','💎',2200,'legendary',true,6)
on conflict(id) do update set name=excluded.name,description=excluded.description,emoji=excluded.emoji,price_coins=excluded.price_coins,rarity=excluded.rarity,active=true,sort_order=excluded.sort_order;
create or replace function public.buy_vibe_pet_home(p_home_id text) returns void language plpgsql security definer set search_path=public,auth as $$
declare v_user uuid:=auth.uid(); v_home public.vibe_pet_homes; v_balance bigint;
begin
 if v_user is null then raise exception 'Требуется вход.'; end if;
 select * into v_home from public.vibe_pet_homes where id=p_home_id and active=true;
 if not found then raise exception 'Этот домик недоступен.'; end if;
 if exists(select 1 from public.vibe_pet_home_inventory where user_id=v_user and home_id=p_home_id) then raise exception 'Этот домик уже куплен.'; end if;
 select balance into v_balance from public.vibe_wallet_balances where user_id=v_user for update;
 if coalesce(v_balance,0)<v_home.price_coins then raise exception 'Недостаточно VIBE COINS.'; end if;
 update public.vibe_wallet_balances set balance=balance-v_home.price_coins,updated_at=now() where user_id=v_user;
 insert into public.vibe_coin_transactions(user_id,amount_delta,transaction_type,description,reference_id) values(v_user,-v_home.price_coins,'pet_home_purchase','Покупка домика: '||v_home.name,p_home_id);
 insert into public.vibe_pet_home_inventory(user_id,home_id) values(v_user,p_home_id);
end $$;
create or replace function public.equip_vibe_pet_home(p_pet_id uuid,p_home_id text) returns public.vibe_pets language plpgsql security definer set search_path=public,auth as $$
declare v_user uuid:=auth.uid(); v_pet public.vibe_pets;
begin
 if v_user is null then raise exception 'Требуется вход.'; end if;
 if not exists(select 1 from public.vibe_pet_home_inventory where user_id=v_user and home_id=p_home_id) then raise exception 'Сначала купи этот домик.'; end if;
 update public.vibe_pets set equipped_home_id=p_home_id where id=p_pet_id and user_id=v_user returning * into v_pet;
 if not found then raise exception 'Питомец не найден.'; end if;
 return v_pet;
end $$;
grant execute on function public.buy_vibe_pet_home(text),public.equip_vibe_pet_home(uuid,text) to authenticated;
