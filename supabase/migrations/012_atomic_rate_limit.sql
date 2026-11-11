-- Atomic per-lane rate limits and AI budget holds (service role only).
-- Reservations use pg_advisory_xact_lock per (lane, ip_digest) so concurrent
-- serverless instances cannot race past count-then-insert checks.

create table public.rate_limit_buckets (
  id bigserial primary key,
  lane text not null,
  ip_digest text not null,
  reserved_at timestamptz not null default now()
);

create index idx_rate_limit_lane_digest_time
  on public.rate_limit_buckets (lane, ip_digest, reserved_at desc);

alter table public.rate_limit_buckets enable row level security;

create table public.ai_budget_holds (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'held'
    check (status in ('held', 'released')),
  created_at timestamptz not null default now()
);

create index idx_ai_budget_holds_status_time
  on public.ai_budget_holds (status, created_at desc)
  where status = 'held';

alter table public.ai_budget_holds enable row level security;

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
  if p_ip_digest is null or length(trim(p_ip_digest)) = 0 then
    return jsonb_build_object('allowed', false, 'retry_after', 60);
  end if;

  perform pg_advisory_xact_lock(hashtext(p_lane || chr(0) || p_ip_digest));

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

create or replace function public.reserve_ai_budget(p_max integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
  v_holds integer;
  v_since timestamptz;
  v_hold_id uuid;
begin
  if p_max is null or p_max < 1 then
    return jsonb_build_object('allowed', false, 'hold_id', null, 'retry_after', 3600);
  end if;

  perform pg_advisory_xact_lock(hashtext('ai_budget_global'));

  v_since := now() - interval '24 hours';

  select count(*)::integer into v_used
  from public.audit_log
  where action like 'ai_%'
    and action <> 'ai_combined_report_generated'
    and created_at >= v_since;

  select count(*)::integer into v_holds
  from public.ai_budget_holds
  where status = 'held'
    and created_at >= v_since;

  if (v_used + v_holds) >= p_max then
    return jsonb_build_object('allowed', false, 'hold_id', null, 'retry_after', 300);
  end if;

  insert into public.ai_budget_holds (status) values ('held')
  returning id into v_hold_id;

  return jsonb_build_object('allowed', true, 'hold_id', v_hold_id, 'retry_after', null);
end;
$$;

create or replace function public.release_ai_budget_hold(p_hold_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_hold_id is null then
    return;
  end if;
  update public.ai_budget_holds
  set status = 'released'
  where id = p_hold_id and status = 'held';
end;
$$;

revoke all on table public.rate_limit_buckets from anon, authenticated, public;
revoke all on table public.ai_budget_holds from anon, authenticated, public;

revoke all on function public.reserve_rate_limit(text, text, integer, integer) from public;
revoke all on function public.reserve_ai_budget(integer) from public;
revoke all on function public.release_ai_budget_hold(uuid) from public;

grant all on table public.rate_limit_buckets to service_role;
grant all on table public.ai_budget_holds to service_role;
grant usage, select on sequence public.rate_limit_buckets_id_seq to service_role;

grant execute on function public.reserve_rate_limit(text, text, integer, integer) to service_role;
grant execute on function public.reserve_ai_budget(integer) to service_role;
grant execute on function public.release_ai_budget_hold(uuid) to service_role;
