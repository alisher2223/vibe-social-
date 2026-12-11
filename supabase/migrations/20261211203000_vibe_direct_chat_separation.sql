create or replace function public.create_direct_conversation(target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  new_conversation_id uuid;
begin
  if caller_id is null then raise exception 'Authentication required'; end if;
  if target_user_id is null or target_user_id = caller_id then raise exception 'Choose another user'; end if;
  if not exists (select 1 from public.profiles p where p.id = target_user_id) then raise exception 'User not found'; end if;
  if exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = caller_id and b.blocked_id = target_user_id)
       or (b.blocker_id = target_user_id and b.blocked_id = caller_id)
  ) then raise exception 'Messaging with this user is unavailable'; end if;

  select cm1.conversation_id into new_conversation_id
  from public.conversation_members cm1
  join public.conversation_members cm2 on cm2.conversation_id = cm1.conversation_id
  where cm1.user_id = caller_id
    and cm2.user_id = target_user_id
    and (select count(*) from public.conversation_members cm3 where cm3.conversation_id = cm1.conversation_id) = 2
  limit 1;

  if new_conversation_id is not null then return new_conversation_id; end if;
  insert into public.conversations default values returning id into new_conversation_id;
  insert into public.conversation_members (conversation_id, user_id)
  values (new_conversation_id, caller_id), (new_conversation_id, target_user_id);
  return new_conversation_id;
end;
$$;
revoke all on function public.create_direct_conversation(uuid) from public, anon;
grant execute on function public.create_direct_conversation(uuid) to authenticated;
