-- Cover frequently joined foreign keys used by the VIBE feed, groups, chats and notifications.
create index if not exists comments_user_id_idx on public.comments (user_id);
create index if not exists conversation_members_user_id_idx on public.conversation_members (user_id);
create index if not exists group_members_user_id_idx on public.group_members (user_id);
create index if not exists group_posts_user_id_idx on public.group_posts (user_id);
create index if not exists groups_owner_id_idx on public.groups (owner_id);
create index if not exists likes_post_id_idx on public.likes (post_id);
create index if not exists messages_sender_id_idx on public.messages (sender_id);
create index if not exists notifications_actor_id_idx on public.notifications (actor_id);
