create schema if not exists private;
revoke all on schema private from public,anon,authenticated;
grant usage on schema private to service_role;
create table if not exists private.vibe_auth_rate_limits(
 fingerprint text primary key check(fingerprint ~ '^[a-f0-9]{64}$'),
 attempts integer not null default 0,
 window_started_at timestamptz not null default now(),
 blocked_until timestamptz
);
revoke all on table private.vibe_auth_rate_limits from public,anon,authenticated;
grant select,insert,update,delete on table private.vibe_auth_rate_limits to service_role;
create or replace function public.consume_vibe_auth_rate_limit(p_fingerprint text,p_limit integer,p_window_seconds integer)
returns boolean language plpgsql security definer set search_path=private,pg_temp as $$
declare v_attempts integer; v_blocked timestamptz;
begin
 if coalesce(current_setting('request.jwt.claim.role',true),'')<>'service_role' then raise exception 'Forbidden'; end if;
 if p_fingerprint !~ '^[a-f0-9]{64}$' or p_limit<1 or p_window_seconds<60 then raise exception 'Invalid rate limit parameters'; end if;
 insert into private.vibe_auth_rate_limits(fingerprint,attempts,window_started_at,blocked_until)
 values(p_fingerprint,1,now(),null)
 on conflict(fingerprint) do update set
  attempts=case when private.vibe_auth_rate_limits.window_started_at<=now()-make_interval(secs=>p_window_seconds) then 1 else private.vibe_auth_rate_limits.attempts+1 end,
  window_started_at=case when private.vibe_auth_rate_limits.window_started_at<=now()-make_interval(secs=>p_window_seconds) then now() else private.vibe_auth_rate_limits.window_started_at end,
  blocked_until=case when private.vibe_auth_rate_limits.blocked_until>now() then private.vibe_auth_rate_limits.blocked_until
   when (case when private.vibe_auth_rate_limits.window_started_at<=now()-make_interval(secs=>p_window_seconds) then 1 else private.vibe_auth_rate_limits.attempts+1 end)>p_limit then now()+make_interval(secs=>p_window_seconds)
   else null end
 returning attempts,blocked_until into v_attempts,v_blocked;
 if random()<0.01 then delete from private.vibe_auth_rate_limits where window_started_at<now()-interval '7 days'; end if;
 return v_attempts<=p_limit and (v_blocked is null or v_blocked<=now());
end $$;
revoke all on function public.consume_vibe_auth_rate_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function public.consume_vibe_auth_rate_limit(text,integer,integer) to service_role;
