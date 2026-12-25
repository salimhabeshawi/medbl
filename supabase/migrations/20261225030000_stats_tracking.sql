-- Privacy-friendly usage counters for the super-admin stats dashboard.
--
-- Stored: daily totals per poem, hourly totals for the whole site, and one row
-- per signed-in user per day. NEVER add an IP address, user agent, cookie id,
-- or per-visit row to these tables.
-- Days and hours are Africa/Addis_Ababa.

create table if not exists public.poem_view_daily (
  poem_id uuid not null references public.poems (id) on delete cascade,
  day date not null,
  views integer not null default 0 check (views >= 0),
  primary key (poem_id, day)
);
create index if not exists poem_view_daily_day_idx
  on public.poem_view_daily (day) include (poem_id, views);

create table if not exists public.poem_share_daily (
  poem_id uuid not null references public.poems (id) on delete cascade,
  day date not null,
  shares integer not null default 0 check (shares >= 0),
  primary key (poem_id, day)
);
create index if not exists poem_share_daily_day_idx
  on public.poem_share_daily (day) include (poem_id, shares);

create table if not exists public.user_activity_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create index if not exists user_activity_daily_day_idx
  on public.user_activity_daily (day) include (user_id);

create table if not exists public.poem_view_hourly (
  day date not null,
  hour smallint not null check (hour between 0 and 23),
  views integer not null default 0 check (views >= 0),
  primary key (day, hour)
);

alter table public.poem_view_daily enable row level security;
alter table public.poem_share_daily enable row level security;
alter table public.user_activity_daily enable row level security;
alter table public.poem_view_hourly enable row level security;

-- No policies and no grants: only the definer functions below touch these.
revoke all on table public.poem_view_daily from public, anon, authenticated;
revoke all on table public.poem_share_daily from public, anon, authenticated;
revoke all on table public.user_activity_daily from public, anon, authenticated;
revoke all on table public.poem_view_hourly from public, anon, authenticated;

-- Same signature, grants, and counting rule as before. Repeat and bot views
-- are filtered by POST /api/poems/[id]/view before this is ever called, so a
-- view it ignores reaches neither the counter nor the daily totals.
create or replace function public.increment_poem_view(p_poem_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local timestamp := now() at time zone 'Africa/Addis_Ababa';
begin
  update public.poems
  set view_count = view_count + 1
  where id = p_poem_id;
  if not found then
    return;
  end if;

  insert into public.poem_view_daily as d (poem_id, day, views)
  values (p_poem_id, v_local::date, 1)
  on conflict (poem_id, day) do update set views = d.views + 1;

  insert into public.poem_view_hourly as h (day, hour, views)
  values (v_local::date, extract(hour from v_local)::smallint, 1)
  on conflict (day, hour) do update set views = h.views + 1;
end;
$$;

-- A share is a completed share sheet or a successful copy of the poem text.
-- The caps live here, not in the app, because anyone can call the RPC directly:
--   signed in: 10 per user, per poem, per day
--   anonymous: 200 per poem, per day, for all anonymous visitors together
-- Returns whether the share was counted.
create or replace function public.record_poem_share(p_poem_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_day date := (now() at time zone 'Africa/Addis_Ababa')::date;
  v_allowed boolean;
begin
  if p_poem_id is null
     or not exists (select 1 from public.poems where id = p_poem_id) then
    return false;
  end if;

  select r.allowed into v_allowed
  from public.check_rate_limit(
    'share:' || encode(sha256(convert_to(
      coalesce(v_uid::text, 'anon') || ':' || p_poem_id::text || ':' || v_day::text,
      'UTF8')), 'hex'),
    case when v_uid is null then 200 else 10 end,
    86400
  ) r;
  if not coalesce(v_allowed, false) then
    return false;
  end if;

  insert into public.poem_share_daily as d (poem_id, day, shares)
  values (p_poem_id, v_day, 1)
  on conflict (poem_id, day) do update set shares = d.shares + 1;
  return true;
end;
$$;

revoke all on function public.record_poem_share(uuid) from public;
grant execute on function public.record_poem_share(uuid) to anon, authenticated;

-- The primary key de-duplicates: repeat calls on the same day write nothing.
create or replace function public.touch_user_activity()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.' using errcode = '28000';
  end if;
  insert into public.user_activity_daily (user_id, day)
  values ((select auth.uid()), (now() at time zone 'Africa/Addis_Ababa')::date)
  on conflict do nothing;
end;
$$;

revoke all on function public.touch_user_activity() from public, anon;
grant execute on function public.touch_user_activity() to authenticated;

-- Active days are personal data, so "export my data" includes them.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := (select auth.uid());
  v_profile jsonb;
  v_poet jsonb;
  v_submissions jsonb;
  v_favorites jsonb;
  v_reports jsonb;
  v_active_days jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '28000';
  end if;

  select to_jsonb(p) into v_profile
  from public.profiles p where p.id = v_uid;

  select to_jsonb(po) into v_poet
  from public.poets po
  join public.profiles p on p.poet_id = po.id
  where p.id = v_uid;

  select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc), '[]'::jsonb)
  into v_submissions
  from public.poem_submissions s where s.submitted_by = v_uid;

  select coalesce(jsonb_agg(to_jsonb(f) order by f.created_at desc), '[]'::jsonb)
  into v_favorites
  from public.favorites f where f.user_id = v_uid;

  select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]'::jsonb)
  into v_reports
  from public.reports r where r.reported_by = v_uid;

  select coalesce(jsonb_agg(a.day order by a.day desc), '[]'::jsonb)
  into v_active_days
  from public.user_activity_daily a where a.user_id = v_uid;

  return jsonb_build_object(
    'exported_at', now(),
    'profile', coalesce(v_profile, '{}'::jsonb),
    'poet_profile', v_poet,
    'submissions', v_submissions,
    'favorites', v_favorites,
    'reports', v_reports,
    'active_days', v_active_days
  );
end;
$$;
