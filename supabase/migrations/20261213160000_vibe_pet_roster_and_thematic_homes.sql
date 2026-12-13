-- Curated VIBE Pets roster: remove tiny critters, add expressive larger companions and species-themed homes.
alter table public.vibe_pet_homes add column if not exists species_id text references public.vibe_pet_species(id) on delete cascade;
create index if not exists vibe_pet_homes_species_active_idx on public.vibe_pet_homes(species_id,active,sort_order);

update public.vibe_pet_species set active=false
where id in ('turtle','hamster','hedgehog','frog','rabbit','koala','owl','otter');

insert into public.vibe_pet_species(id,name,emoji,description,personality_pool,growth_days,active,sort_order) values
('lion','Львёнок','🦁','Маленький король с пушистой гривой и большим сердцем.',array['Смелый и ласковый','Любит внимание и приключения'],22,true,11),
('bear','Медвежонок','🐻','Мягкий и сильный друг, который обожает уют.',array['Добрый защитник','Спокойный сладкоежка'],21,true,12),
('raccoon','Енот','🦝','Любопытный исследователь с ловкими лапками.',array['Хитрый и весёлый','Ночной исследователь'],18,true,13),
('horse','Лошадка','🐴','Грациозный и быстрый друг для больших приключений.',array['Свободолюбивый и добрый','Энергичный и верный'],23,true,14)
on conflict(id) do update set name=excluded.name,emoji=excluded.emoji,description=excluded.description,personality_pool=excluded.personality_pool,growth_days=excluded.growth_days,active=true,sort_order=excluded.sort_order;

insert into public.vibe_pet_homes(id,name,description,emoji,price_coins,rarity,active,sort_order,species_id) values
('cat_cafe','Кошачья мансарда','Тёплая мансарда с мягкими подушками, когтеточкой и видом на ночной город.','🏙️',450,'rare',true,20,'cat'),
('capybara_lagoon','Тихая лагуна','Тёплый термальный пруд, камни для отдыха и тропические растения.','🌴',700,'epic',true,21,'capybara'),
('fox_forest_den','Лесная нора','Сказочный домик среди сосен, фонариков и осенних листьев.','🌲',650,'epic',true,22,'fox'),
('snow_leopard_peak','Горное шале','Снежное убежище высоко в горах с кристальным льдом и тёплой лежанкой.','🏔️',950,'epic',true,23,'snow_leopard'),
('dog_paw_villa','Вилла Лапки','Просторный дворик, мячики, будка премиум-класса и уютная веранда.','🐾',500,'rare',true,24,'dog'),
('penguin_ice_palace','Ледяной дворец','Сияющий ледяной дом с северным сиянием и снежной горкой.','🧊',850,'epic',true,25,'penguin'),
('panda_bamboo_grove','Бамбуковый сад','Уютная пагода среди бамбука и мягких зелёных холмов.','🎋',800,'epic',true,26,'panda'),
('red_panda_treehouse','Домик на дереве','Высокий лесной домик с мостиками и тёплыми гирляндами.','🌳',850,'epic',true,27,'red_panda'),
('lion_savanna_palace','Дворец саванны','Королевский каменный дом среди золотых трав и тёплого заката.','🦁',1200,'legendary',true,28,'lion'),
('bear_mountain_cabin','Медвежья берлога','Большая деревянная хижина с камином и запасом мёда.','🪵',900,'epic',true,29,'bear'),
('raccoon_night_camp','Ночной лагерь','Уютный лагерь с фонарями, сундуками и звёздным небом.','🏕️',750,'epic',true,30,'raccoon'),
('horse_meadow_stable','Луговая конюшня','Светлая конюшня с просторным зелёным лугом и деревянным забором.','🌾',950,'epic',true,31,'horse')
on conflict(id) do update set name=excluded.name,description=excluded.description,emoji=excluded.emoji,price_coins=excluded.price_coins,rarity=excluded.rarity,active=true,sort_order=excluded.sort_order,species_id=excluded.species_id;

create or replace function public.equip_vibe_pet_home(p_pet_id uuid,p_home_id text) returns public.vibe_pets language plpgsql security definer set search_path=public,auth as $$
declare v_user uuid:=auth.uid(); v_pet public.vibe_pets; v_home public.vibe_pet_homes;
begin
 if v_user is null then raise exception 'Требуется вход.'; end if;
 select * into v_pet from public.vibe_pets where id=p_pet_id and user_id=v_user;
 if not found then raise exception 'Питомец не найден.'; end if;
 select * into v_home from public.vibe_pet_homes where id=p_home_id and active=true;
 if not found then raise exception 'Домик недоступен.'; end if;
 if v_home.species_id is not null and v_home.species_id<>v_pet.species_id then raise exception 'Этот домик создан для другого питомца.'; end if;
 if not exists(select 1 from public.vibe_pet_home_inventory where user_id=v_user and home_id=p_home_id) then raise exception 'Сначала купи этот домик.'; end if;
 update public.vibe_pets set equipped_home_id=p_home_id where id=p_pet_id returning * into v_pet;
 return v_pet;
end $$;
grant execute on function public.equip_vibe_pet_home(uuid,text) to authenticated;
