create table if not exists public.vibe_wallet_balances (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.vibe_coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount_delta bigint not null check (amount_delta <> 0),
  transaction_type text not null check (transaction_type in ('credit','debit','purchase','refund','reward','admin_adjustment')),
  description text not null check (char_length(description) between 1 and 160),
  reference_id text,
  created_at timestamptz not null default now(),
  constraint vibe_coin_transaction_direction check (
    (transaction_type in ('credit','refund','reward','admin_adjustment') and amount_delta > 0)
    or (transaction_type in ('debit','purchase') and amount_delta < 0)
  )
);
create index if not exists vibe_coin_transactions_user_created_idx on public.vibe_coin_transactions(user_id, created_at desc);
alter table public.vibe_wallet_balances enable row level security;
alter table public.vibe_coin_transactions enable row level security;
drop policy if exists "Users can read their own VIBE wallet" on public.vibe_wallet_balances;
create policy "Users can read their own VIBE wallet" on public.vibe_wallet_balances for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can read their own VIBE coin history" on public.vibe_coin_transactions;
create policy "Users can read their own VIBE coin history" on public.vibe_coin_transactions for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.vibe_wallet_balances from anon, authenticated;
revoke all on public.vibe_coin_transactions from anon, authenticated;
grant select on public.vibe_wallet_balances to authenticated;
grant select on public.vibe_coin_transactions to authenticated;
insert into public.vibe_wallet_balances(user_id) select id from public.profiles on conflict (user_id) do nothing;
create or replace function public.create_vibe_wallet_for_new_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.vibe_wallet_balances(user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.create_vibe_wallet_for_new_profile() from public, anon, authenticated;
drop trigger if exists create_vibe_wallet_after_profile_insert on public.profiles;
create trigger create_vibe_wallet_after_profile_insert after insert on public.profiles for each row execute function public.create_vibe_wallet_for_new_profile();
