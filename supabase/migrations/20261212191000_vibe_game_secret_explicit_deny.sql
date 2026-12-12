-- Explicit deny policy: secret game answers are only accessed inside validated server RPCs.
drop policy if exists "game room secrets are server only" on public.game_room_secrets;
create policy "game room secrets are server only"
on public.game_room_secrets for all to authenticated
using (false) with check (false);
