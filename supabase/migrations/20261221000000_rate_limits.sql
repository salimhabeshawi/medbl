-- Distributed, atomic fixed-window rate limiting backed by Postgres.
-- Zero external services required (fits Supabase + Vercel free tiers).
--
-- Privacy: callers store SHA-256 key digests inside `bucket_key`, never raw
-- IP addresses or email addresses.

create table if not exists public.rate_limits (
  bucket_key text primary key check (char_length(bucket_key) between 1 and 128),
  count integer not null default 1 check (count > 0),
  window_expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists rate_limits_window_expires_at_idx
  on public.rate_limits (window_expires_at);

alter table public.rate_limits enable row level security;

-- Lock down direct table access completely: clients interact only through
-- check_rate_limit(), never reading or mutating buckets directly.
revoke all on table public.rate_limits from public, anon, authenticated;

create or replace function public.check_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_window_end timestamptz;
  v_count integer;
begin
  if p_bucket_key is null
     or char_length(p_bucket_key) = 0
     or char_length(p_bucket_key) > 128 then
    raise exception 'Invalid rate limit bucket key';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 1000 then
    raise exception 'Invalid rate limit threshold';
  end if;

  if p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit window';
  end if;

  -- Atomic upsert: reset expired windows, otherwise increment counter
  -- (capped at p_limit + 1 to prevent unbounded integer growth).
  insert into public.rate_limits as rl (bucket_key, count, window_expires_at, updated_at)
  values (
    p_bucket_key,
    1,
    v_now + make_interval(secs => p_window_seconds),
    v_now
  )
  on conflict (bucket_key) do update
  set
    count = case
      when rl.window_expires_at <= v_now then 1
      else least(rl.count + 1, p_limit + 1)
    end,
    window_expires_at = case
      when rl.window_expires_at <= v_now then v_now + make_interval(secs => p_window_seconds)
      else rl.window_expires_at
    end,
    updated_at = v_now
  returning rl.count, rl.window_expires_at
  into v_count, v_window_end;

  -- Opportunistically prune a small batch of expired rows (~2% of calls)
  -- so the table stays tiny without requiring pg_cron.
  if random() < 0.02 then
    delete from public.rate_limits
    where bucket_key in (
      select bucket_key
      from public.rate_limits
      where window_expires_at <= v_now
      limit 100
    );
  end if;

  return query select
    (v_count <= p_limit) as allowed,
    greatest(p_limit - v_count, 0) as remaining,
    greatest(ceil(extract(epoch from (v_window_end - v_now)))::integer, 1) as retry_after_seconds;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public;
-- This app uses the publishable key without a service-role key on the server.
-- If you later add SUPABASE_SERVICE_ROLE_KEY for server-only rate limiting,
-- revoke execute from anon, authenticated and grant it only to service_role.
grant execute on function public.check_rate_limit(text, integer, integer) to anon, authenticated;
