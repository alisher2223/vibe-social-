create or replace function public.buy_vibe_pet_home(p_home_id text) returns void
language plpgsql security definer set search_path=public,auth as $$
declare v_user uuid:=auth.uid(); v_home public.vibe_pet_homes; v_balance bigint;
begin
 if v_user is null then raise exception 'Требуется вход.'; end if;
 select * into v_home from public.vibe_pet_homes where id=p_home_id and active=true;
 if not found then raise exception 'Этот домик недоступен.'; end if;
 if exists(select 1 from public.vibe_pet_home_inventory where user_id=v_user and home_id=p_home_id) then raise exception 'Этот домик уже куплен.'; end if;
 if v_home.price_coins>0 then
   select balance into v_balance from public.vibe_wallet_balances where user_id=v_user for update;
   if coalesce(v_balance,0)<v_home.price_coins then raise exception 'Недостаточно VIBE COINS.'; end if;
   update public.vibe_wallet_balances set balance=balance-v_home.price_coins,updated_at=now() where user_id=v_user;
   if not found then raise exception 'Кошелёк не найден. Обнови баланс и попробуй снова.'; end if;
   insert into public.vibe_coin_transactions(user_id,amount_delta,transaction_type,description,reference_id)
   values(v_user,-v_home.price_coins,'purchase','Покупка домика: '||v_home.name,p_home_id);
 end if;
 insert into public.vibe_pet_home_inventory(user_id,home_id) values(v_user,p_home_id);
end $$;
create or replace function public.buy_vibe_pet_skin(p_skin_id text) returns void
language plpgsql security definer set search_path=public,auth as $$
declare v_user uuid:=auth.uid(); v_skin public.vibe_pet_skins; v_balance bigint;
begin
 if v_user is null then raise exception 'Требуется вход.'; end if;
 select * into v_skin from public.vibe_pet_skins where id=p_skin_id and active=true;
 if not found then raise exception 'Этот скин недоступен.'; end if;
 if exists(select 1 from public.vibe_pet_skin_inventory where user_id=v_user and skin_id=p_skin_id) then raise exception 'Этот скин уже куплен.'; end if;
 if v_skin.price_coins>0 then
   select balance into v_balance from public.vibe_wallet_balances where user_id=v_user for update;
   if coalesce(v_balance,0)<v_skin.price_coins then raise exception 'Недостаточно VIBE COINS.'; end if;
   update public.vibe_wallet_balances set balance=balance-v_skin.price_coins,updated_at=now() where user_id=v_user;
   if not found then raise exception 'Кошелёк не найден. Обнови баланс и попробуй снова.'; end if;
   insert into public.vibe_coin_transactions(user_id,amount_delta,transaction_type,description,reference_id)
   values(v_user,-v_skin.price_coins,'purchase','Покупка скина: '||v_skin.name,p_skin_id);
 end if;
 insert into public.vibe_pet_skin_inventory(user_id,skin_id) values(v_user,p_skin_id);
end $$;
revoke all on function public.buy_vibe_pet_home(text) from public, anon;
revoke all on function public.equip_vibe_pet_home(uuid,text) from public, anon;
revoke all on function public.buy_vibe_pet_skin(text) from public, anon;
revoke all on function public.equip_vibe_pet_skin(uuid,text) from public, anon;
grant execute on function public.buy_vibe_pet_home(text),public.equip_vibe_pet_home(uuid,text),public.buy_vibe_pet_skin(text),public.equip_vibe_pet_skin(uuid,text) to authenticated;
drop policy if exists "Users read own pet homes" on public.vibe_pet_home_inventory;
create policy "Users read own pet homes" on public.vibe_pet_home_inventory for select to authenticated using((select auth.uid())=user_id);
create index if not exists vibe_pet_home_inventory_home_id_idx on public.vibe_pet_home_inventory(home_id);
create index if not exists vibe_pets_equipped_home_id_idx on public.vibe_pets(equipped_home_id);
