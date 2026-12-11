create or replace function private.is_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_members mine
    where mine.conversation_id = target_conversation_id
      and mine.user_id = (select auth.uid())
  )
  and not (
    (select count(*) from public.conversation_members cm where cm.conversation_id = target_conversation_id) = 2
    and exists (
      select 1
      from public.conversation_members mine
      join public.conversation_members other_member
        on other_member.conversation_id = mine.conversation_id
       and other_member.user_id <> mine.user_id
      join public.user_blocks b
        on (b.blocker_id = mine.user_id and b.blocked_id = other_member.user_id)
        or (b.blocker_id = other_member.user_id and b.blocked_id = mine.user_id)
      where mine.conversation_id = target_conversation_id
        and mine.user_id = (select auth.uid())
    )
  );
$$;

alter table public.user_blocks drop constraint if exists user_blocks_no_self_block;
alter table public.user_blocks add constraint user_blocks_no_self_block check (blocker_id <> blocked_id);
