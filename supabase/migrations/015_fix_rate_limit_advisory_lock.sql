-- PostgreSQL text cannot contain a NUL separator. Lock the lane and digest as
-- two integer keys so each reservation remains atomic without building a text key.
create or replace function public.reserve_rate_limit(
  p_lane text,
  p_ip_digest text,
  p_max integer,
  p_window_seconds integer
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_oldest timestamptz;
  v_retry integer;
  v_window interval;
begin
  if p_max is null or p_max < 1 or p_window_seconds is null or p_window_seconds < 1 then
    return jsonb_build_object('allowed', false, 'retry_after', 60);
  end if;
  if p_lane is null or length(trim(p_lane)) = 0
      or p_ip_digest is null or length(trim(p_ip_digest)) = 0 then
    return jsonb_build_object('allowed', false, 'retry_after', 60);
  end if;

  perform pg_advisory_xact_lock(hashtext(p_lane), hashtext(p_ip_digest));
  v_window := make_interval(secs => p_window_seconds);

  select count(*)::integer, min(reserved_at)
    into v_count, v_oldest
  from public.rate_limit_buckets
  where lane = p_lane
    and ip_digest = p_ip_digest
    and reserved_at > now() - v_window;

  if v_count >= p_max then
    v_retry := greatest(
      1,
      ceil(extract(epoch from (v_oldest + v_window - now())))::integer
    );
    return jsonb_build_object('allowed', false, 'retry_after', v_retry);
  end if;

  insert into public.rate_limit_buckets (lane, ip_digest) values (p_lane, p_ip_digest);
  return jsonb_build_object('allowed', true, 'retry_after', null);
end;
$$;

revoke all on function public.reserve_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.reserve_rate_limit(text, text, integer, integer) to service_role;
