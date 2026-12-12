-- Room rows contain only public match state; participant RLS protects every row.
-- Table-level SELECT is required by Postgres Changes; writes remain RPC-only.
revoke all on public.game_rooms from anon, authenticated;
grant select on public.game_rooms to authenticated;
