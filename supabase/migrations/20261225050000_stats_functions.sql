-- Super-admin analytics. Rules shared by every function in this file:
--   * is_super_admin() is checked in the body; anyone else gets 'not found'
--   * ranges are half-open: p_from <= t < p_to
--   * buckets are Africa/Addis_Ababa, weeks start on Monday
--   * empty buckets come back as zeros
--   * only aggregates are returned: no user ids, no emails

-- ---------------------------------------------------------------------------
-- Internal helpers (no client EXECUTE)
-- ---------------------------------------------------------------------------
create or replace function public.stats_guard()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_super_admin() then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.stats_check_range(p_from timestamptz, p_to timestamptz)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_from is null or p_to is null or p_from >= p_to
     or not isfinite(p_from) or not isfinite(p_to) then
    raise exception 'Invalid date range.' using errcode = '22023';
  end if;
end;
$$;

create or replace function public.stats_bucket(p_granularity text, p_at timestamptz)
returns date
language sql
immutable
set search_path = ''
as $$
  select date_trunc(p_granularity, p_at at time zone 'Africa/Addis_Ababa')::date;
$$;

create or replace function public.stats_buckets(
  p_from timestamptz, p_to timestamptz, p_granularity text
)
returns table (bucket date, bucket_end timestamptz)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_first timestamp;
  v_last timestamp;
  v_step interval;
  v_estimate numeric;
begin
  perform public.stats_check_range(p_from, p_to);
  if p_granularity is null or p_granularity not in ('day', 'week', 'month', 'year') then
    raise exception 'Invalid granularity.' using errcode = '22023';
  end if;

  v_first := date_trunc(p_granularity, p_from at time zone 'Africa/Addis_Ababa');
  v_last := date_trunc(p_granularity, (p_to - interval '1 microsecond') at time zone 'Africa/Addis_Ababa');
  v_step := ('1 ' || p_granularity)::interval;

  v_estimate := case p_granularity
    when 'day' then (v_last::date - v_first::date) + 1
    when 'week' then (v_last::date - v_first::date) / 7 + 1
    when 'month' then (extract(year from v_last) - extract(year from v_first)) * 12
                      + extract(month from v_last) - extract(month from v_first) + 1
    else extract(year from v_last) - extract(year from v_first) + 1
  end;
  if v_estimate > 400 then
    raise exception 'Too many buckets: at most 400 per request.' using errcode = '22023';
  end if;

  return query
    select g::date,
           least((g + v_step) at time zone 'Africa/Addis_Ababa', p_to)
    from generate_series(v_first, v_last, v_step) g;
end;
$$;

-- One row per metric for a single period; stats_kpis compares two of these.
create or replace function public.stats_period_values(p_from timestamptz, p_to timestamptz)
returns table (metric text, value numeric)
language sql
stable
security definer
set search_path = ''
set work_mem = '32MB'
as $$
  with bounds as (
    select (p_from at time zone 'Africa/Addis_Ababa')::date as d1,
           ((p_to - interval '1 microsecond') at time zone 'Africa/Addis_Ababa')::date as d2
  ),
  users as (
    select count(*) as total, count(*) filter (where created_at >= p_from) as fresh
    from auth.users where created_at < p_to
  ),
  first_poems as (
    select poet_id, min(created_at) as first_at, count(*) as poems,
           count(*) filter (where created_at >= p_from) as fresh
    from public.poems where created_at < p_to group by poet_id
  ),
  poems as (
    select coalesce(sum(poems), 0) as total, coalesce(sum(fresh), 0) as fresh,
           count(*) as poets, count(*) filter (where first_at >= p_from) as fresh_poets
    from first_poems
  ),
  reviews as (
    select count(*) filter (where status = 'approved') as approved,
           count(*) filter (where status = 'rejected') as rejected
    from public.poem_submissions
    where reviewed_at >= p_from and reviewed_at < p_to
  )
  select v.metric, v.value
  from users u, poems p, reviews r, bounds b,
  lateral (values
    ('total_users', u.total::numeric),
    ('new_users', u.fresh),
    ('active_users', (select count(*) from (
                        select a.user_id from public.user_activity_daily a
                        where a.day between b.d1 and b.d2 group by a.user_id) z)),
    ('total_poems', p.total),
    ('new_poems', p.fresh),
    ('total_poets', p.poets),
    ('new_poets', p.fresh_poets),
    ('views', (select coalesce(sum(d.views), 0) from public.poem_view_daily d
                where d.day between b.d1 and b.d2)),
    ('shares', (select coalesce(sum(d.shares), 0) from public.poem_share_daily d
                 where d.day between b.d1 and b.d2)),
    ('favorites', (select count(*) from public.favorites f
                    where f.created_at >= p_from and f.created_at < p_to)),
    ('submissions', (select count(*) from public.poem_submissions s
                      where s.created_at >= p_from and s.created_at < p_to)),
    ('approvals', r.approved),
    ('rejections', r.rejected),
    ('approval_rate', round(100.0 * r.approved / nullif(r.approved + r.rejected, 0), 1)),
    ('reports_opened', (select count(*) from public.reports x
                         where x.created_at >= p_from and x.created_at < p_to)),
    ('reports_resolved', (select count(*) from public.reports x
                           where x.resolved_at >= p_from and x.resolved_at < p_to)),
    ('open_reports', (select count(*) from public.reports x
                       where x.created_at < p_to and (x.status = 'open' or x.resolved_at >= p_to)))
  ) as v (metric, value);
$$;

-- ---------------------------------------------------------------------------
-- Dashboard metadata
-- ---------------------------------------------------------------------------
create or replace function public.stats_meta()
returns table (tracking_since date, first_data_on date)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  return query select
    (select min(day) from public.poem_view_daily),
    public.stats_bucket('day', least(
      (select min(created_at) from auth.users),
      (select min(created_at) from public.poems)));
end;
$$;

-- 1. KPIs: this period against the preceding period of equal length.
create or replace function public.stats_kpis(p_from timestamptz, p_to timestamptz)
returns table (metric text, current_value numeric, previous_value numeric, delta_pct numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  perform public.stats_check_range(p_from, p_to);
  return query
    select c.metric, c.value, p.value,
           round(100.0 * (c.value - p.value) / nullif(p.value, 0), 1)
    from public.stats_period_values(p_from, p_to) c
    join public.stats_period_values(p_from - (p_to - p_from), p_from) p using (metric);
end;
$$;

-- 2. New users by sign-up method.
create or replace function public.stats_signups_series(
  p_from timestamptz, p_to timestamptz, p_granularity text
)
returns table (bucket date, email bigint, google bigint, other bigint, total bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  return query
    with s as (
      select public.stats_bucket(p_granularity, u.created_at) as b,
             count(*) filter (where u.raw_app_meta_data ->> 'provider' = 'email') as email,
             count(*) filter (where u.raw_app_meta_data ->> 'provider' = 'google') as google,
             count(*) as total
      from auth.users u
      where u.created_at >= p_from and u.created_at < p_to
      group by 1
    )
    select g.bucket, coalesce(s.email, 0), coalesce(s.google, 0),
           coalesce(s.total - s.email - s.google, 0), coalesce(s.total, 0)
    from public.stats_buckets(p_from, p_to, p_granularity) g
    left join s on s.b = g.bucket
    order by g.bucket;
end;
$$;

-- 3. Cumulative users, poems, and poets, including everything before p_from.
create or replace function public.stats_growth_cumulative(
  p_from timestamptz, p_to timestamptz, p_granularity text
)
returns table (bucket date, users bigint, poems bigint, poets bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  return query
    with events as (
      select created_at as at, 1 as u, 0 as pm, 0 as pt from auth.users where created_at < p_to
      union all
      select created_at, 0, 1, 0 from public.poems where created_at < p_to
      union all
      select min(created_at), 0, 0, 1 from public.poems where created_at < p_to group by poet_id
    ),
    sums as (
      select public.stats_bucket(p_granularity, greatest(at, p_from)) as b,
             sum(u) as u, sum(pm) as pm, sum(pt) as pt
      from events group by 1
    )
    select g.bucket,
           (sum(coalesce(s.u, 0)) over w)::bigint,
           (sum(coalesce(s.pm, 0)) over w)::bigint,
           (sum(coalesce(s.pt, 0)) over w)::bigint
    from public.stats_buckets(p_from, p_to, p_granularity) g
    left join sums s on s.b = g.bucket
    window w as (order by g.bucket)
    order by g.bucket;
end;
$$;

-- 4. Views, shares, favorites, and distinct active users.
create or replace function public.stats_activity_series(
  p_from timestamptz, p_to timestamptz, p_granularity text
)
returns table (bucket date, views bigint, shares bigint, favorites bigint, active_users bigint)
language plpgsql
stable
security definer
set search_path = ''
set work_mem = '32MB'
as $$
declare
  d1 date := (p_from at time zone 'Africa/Addis_Ababa')::date;
  d2 date := ((p_to - interval '1 microsecond') at time zone 'Africa/Addis_Ababa')::date;
begin
  perform public.stats_guard();
  return query
    with v as (
      select date_trunc(p_granularity, d.day::timestamp)::date as b, sum(d.views)::bigint as n
      from public.poem_view_daily d where d.day between d1 and d2 group by 1
    ), s as (
      select date_trunc(p_granularity, d.day::timestamp)::date as b, sum(d.shares)::bigint as n
      from public.poem_share_daily d where d.day between d1 and d2 group by 1
    ), f as (
      select public.stats_bucket(p_granularity, x.created_at) as b, count(*) as n
      from public.favorites x where x.created_at >= p_from and x.created_at < p_to group by 1
    ), a as (
      select u.b, count(*) as n
      from (
        select date_trunc(p_granularity, d.day::timestamp)::date as b, d.user_id
        from public.user_activity_daily d
        where p_granularity <> 'day' and d.day between d1 and d2 group by 1, 2
        union all
        -- (user_id, day) is the primary key, so days need no de-duplication.
        select d.day, d.user_id from public.user_activity_daily d
        where p_granularity = 'day' and d.day between d1 and d2
      ) u group by 1
    )
    select g.bucket, coalesce(v.n, 0), coalesce(s.n, 0), coalesce(f.n, 0), coalesce(a.n, 0)
    from public.stats_buckets(p_from, p_to, p_granularity) g
    left join v on v.b = g.bucket
    left join s on s.b = g.bucket
    left join f on f.b = g.bucket
    left join a on a.b = g.bucket
    order by g.bucket;
end;
$$;

-- 5. Submissions. There is no "own poem" column, so a submission counts as the
--    submitter's own when its poet is the one linked to their profile.
--    Cancelled submissions are hard-deleted and therefore never counted.
create or replace function public.stats_submissions_series(
  p_from timestamptz, p_to timestamptz, p_granularity text
)
returns table (
  bucket date, received bigint, approved bigint, rejected bigint,
  pending_at_end bigint, own_poem bigint, other_poet bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  return query
    with r as (
      select public.stats_bucket(p_granularity, s.created_at) as b, count(*) as n,
             count(*) filter (where pr.poet_id is not null) as own
      from public.poem_submissions s
      left join public.profiles pr on pr.id = s.submitted_by and pr.poet_id = s.poet_id
      where s.created_at >= p_from and s.created_at < p_to group by 1
    ), d as (
      select public.stats_bucket(p_granularity, s.reviewed_at) as b,
             count(*) filter (where s.status = 'approved') as ok,
             count(*) filter (where s.status = 'rejected') as ko
      from public.poem_submissions s
      where s.reviewed_at >= p_from and s.reviewed_at < p_to group by 1
    ), flow as (
      -- +1 when received, -1 when reviewed. Rows with an unknown review time
      -- are left out of the queue entirely.
      select public.stats_bucket(p_granularity, greatest(e.at, p_from)) as b, sum(e.n) as n
      from (
        select s.created_at as at, 1 as n from public.poem_submissions s
        where s.created_at < p_to and (s.status = 'pending' or s.reviewed_at is not null)
        union all
        select s.reviewed_at, -1 from public.poem_submissions s where s.reviewed_at < p_to
      ) e group by 1
    )
    select g.bucket, coalesce(r.n, 0), coalesce(d.ok, 0), coalesce(d.ko, 0),
           (sum(coalesce(flow.n, 0)) over (order by g.bucket))::bigint,
           coalesce(r.own, 0), coalesce(r.n - r.own, 0)
    from public.stats_buckets(p_from, p_to, p_granularity) g
    left join r on r.b = g.bucket
    left join d on d.b = g.bucket
    left join flow on flow.b = g.bucket
    order by g.bucket;
end;
$$;

-- 6. Reports. Removing a disputed poem deletes its reports with it.
create or replace function public.stats_reports_series(
  p_from timestamptz, p_to timestamptz, p_granularity text
)
returns table (bucket date, opened bigint, resolved bigint, open_at_end bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  return query
    with o as (
      select public.stats_bucket(p_granularity, x.created_at) as b, count(*) as n
      from public.reports x where x.created_at >= p_from and x.created_at < p_to group by 1
    ), c as (
      select public.stats_bucket(p_granularity, x.resolved_at) as b, count(*) as n
      from public.reports x where x.resolved_at >= p_from and x.resolved_at < p_to group by 1
    ), flow as (
      select public.stats_bucket(p_granularity, greatest(e.at, p_from)) as b, sum(e.n) as n
      from (
        select x.created_at as at, 1 as n from public.reports x
        where x.created_at < p_to and (x.status = 'open' or x.resolved_at is not null)
        union all
        select x.resolved_at, -1 from public.reports x where x.resolved_at < p_to
      ) e group by 1
    )
    select g.bucket, coalesce(o.n, 0), coalesce(c.n, 0),
           (sum(coalesce(flow.n, 0)) over (order by g.bucket))::bigint
    from public.stats_buckets(p_from, p_to, p_granularity) g
    left join o on o.b = g.bucket
    left join c on c.b = g.bucket
    left join flow on flow.b = g.bucket
    order by g.bucket;
end;
$$;

-- 7. Daily, weekly (7-day), and monthly (30-day) active users.
--    Each active day keeps its user counted for the next 7 / 30 days or until
--    that user's next active day, so a running sum gives distinct users in one
--    pass instead of one distinct count per day.
create or replace function public.stats_stickiness(p_from timestamptz, p_to timestamptz)
returns table (bucket date, dau bigint, wau bigint, mau bigint, ratio numeric)
language plpgsql
stable
security definer
set search_path = ''
set work_mem = '32MB'
as $$
declare
  d1 date := (p_from at time zone 'Africa/Addis_Ababa')::date;
  d2 date := ((p_to - interval '1 microsecond') at time zone 'Africa/Addis_Ababa')::date;
begin
  perform public.stats_guard();
  return query
    with gaps as (
      select x.day, lead(x.day) over (partition by x.user_id order by x.day) - x.day as gap
      from public.user_activity_daily x where x.day between d1 - 29 and d2
    ), a as (
      -- Collapse to (day, gap) counts first: a gap past 30 days acts like none.
      select day, day + least(gap, 30) as nxt, count(*) as n
      from gaps group by 1, 2
    ), e as (
      select day as d, n as dn, n as wn, n as mn from a
      union all select day + 1, -n, 0, 0 from a
      union all select least(day + 7, nxt), 0, -n, 0 from a
      union all select least(day + 30, nxt), 0, 0, -n from a
    ), s as (
      select greatest(e.d, d1) as d, sum(dn) as dn, sum(wn) as wn, sum(mn) as mn
      from e where e.d <= d2 group by 1
    ), t as (
      select g.bucket as b,
             sum(coalesce(s.dn, 0)) over (order by g.bucket) as dn,
             sum(coalesce(s.wn, 0)) over (order by g.bucket) as wn,
             sum(coalesce(s.mn, 0)) over (order by g.bucket) as mn
      from public.stats_buckets(p_from, p_to, 'day') g
      left join s on s.d = g.bucket
    )
    select t.b, t.dn::bigint, t.wn::bigint, t.mn::bigint,
           coalesce(round(100.0 * t.dn / nullif(t.mn, 0), 1), 0)
    from t order by t.b;
end;
$$;

-- 8. Funnel for users who signed up in the range. "Opened a poem" is not
--    derivable: views are never tied to an account.
create or replace function public.stats_funnel(p_from timestamptz, p_to timestamptz)
returns table (step smallint, stage text, users bigint, pct_of_signups numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  perform public.stats_check_range(p_from, p_to);
  return query
    with c as (
      select u.id from auth.users u where u.created_at >= p_from and u.created_at < p_to
    ), n as (
      select count(*) as signed,
        count(*) filter (where exists (
          select 1 from public.favorites f where f.user_id = c.id)) as fav,
        count(*) filter (where exists (
          select 1 from public.poem_submissions s where s.submitted_by = c.id)) as sub,
        count(*) filter (where exists (
          select 1 from public.poem_submissions s
          where s.submitted_by = c.id and s.status = 'approved')) as ok
      from c
    )
    select v.step::smallint, v.stage, v.users,
           coalesce(round(100.0 * v.users / nullif(n.signed, 0), 1), 0)
    from n, lateral (values
      (1, 'signed_up', n.signed), (2, 'favorited', n.fav),
      (3, 'submitted', n.sub), (4, 'approved', n.ok)
    ) as v (step, stage, users)
    order by v.step;
end;
$$;

-- 9. Weekly signup cohorts. Weeks that have not started yet, and weeks from
--    before activity was recorded, are omitted rather than shown as zero.
create or replace function public.stats_cohorts(p_weeks integer default 12)
returns table (cohort_week date, cohort_size bigint, week_offset integer, active_users bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_weeks integer := greatest(1, least(coalesce(p_weeks, 12), 26));
  v_now date := public.stats_bucket('week', now());
  v_tracked date := (select date_trunc('week', min(day)::timestamp)::date
                     from public.user_activity_daily);
begin
  perform public.stats_guard();
  return query
    with members as (
      select u.id, public.stats_bucket('week', u.created_at) as w
      from auth.users u
      where u.created_at >= ((v_now - 7 * (v_weeks - 1))::timestamp at time zone 'Africa/Addis_Ababa')
    ), sizes as (
      select m.w, count(*) as n from members m group by m.w
    ), act as (
      select m.w, (date_trunc('week', a.day::timestamp)::date - m.w) / 7 as k,
             count(distinct a.user_id) as n
      from members m join public.user_activity_daily a on a.user_id = m.id
      group by 1, 2
    )
    select s.w, s.n, k.k, coalesce(act.n, 0)
    from sizes s
    cross join lateral generate_series(0, (v_now - s.w) / 7) as k (k)
    left join act on act.w = s.w and act.k = k.k
    where s.w + 7 * k.k >= v_tracked
    order by s.w, k.k;
end;
$$;

-- 10. Views by ISO weekday (1 = Monday) and hour.
create or replace function public.stats_heatmap_weekday_hour(p_from timestamptz, p_to timestamptz)
returns table (weekday smallint, hour smallint, views bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  perform public.stats_check_range(p_from, p_to);
  return query
    select w.w::smallint, h.h::smallint, coalesce(sum(v.views), 0)::bigint
    from generate_series(1, 7) w (w)
    cross join generate_series(0, 23) h (h)
    left join public.poem_view_hourly v
      on extract(isodow from v.day) = w.w and v.hour = h.h
     and v.day between (p_from at time zone 'Africa/Addis_Ababa')::date
                   and ((p_to - interval '1 microsecond') at time zone 'Africa/Addis_Ababa')::date
    group by 1, 2 order by 1, 2;
end;
$$;

-- Per-poem totals for a range, shared by the two leaderboards and the mix.
create or replace function public.stats_poem_totals(p_from timestamptz, p_to timestamptz)
returns table (poem_id uuid, views bigint, shares bigint, favorites bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with b as (
    select (p_from at time zone 'Africa/Addis_Ababa')::date as d1,
           ((p_to - interval '1 microsecond') at time zone 'Africa/Addis_Ababa')::date as d2
  ), u as (
    select d.poem_id, sum(d.views) as v, 0::bigint as s, 0::bigint as f
    from public.poem_view_daily d, b where d.day between b.d1 and b.d2 group by 1
    union all
    select d.poem_id, 0, sum(d.shares), 0
    from public.poem_share_daily d, b where d.day between b.d1 and b.d2 group by 1
    union all
    select x.poem_id, 0, 0, count(*)
    from public.favorites x where x.created_at >= p_from and x.created_at < p_to group by 1
  )
  select u.poem_id, sum(u.v)::bigint, sum(u.s)::bigint, sum(u.f)::bigint
  from u group by u.poem_id;
$$;

-- 11. Top poems. favorite_rate = favorites per 100 views, for poems with at
--     least 20 views in the range.
create or replace function public.stats_top_poems(
  p_from timestamptz, p_to timestamptz, p_metric text, p_limit integer default 10
)
returns table (
  poem_id uuid, poem_number integer, title text,
  poet_name_am text, poet_name_en text, value numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_min_views constant integer := 20;
begin
  perform public.stats_guard();
  perform public.stats_check_range(p_from, p_to);
  if p_metric is null or p_metric not in ('views', 'favorites', 'shares', 'favorite_rate') then
    raise exception 'Invalid metric.' using errcode = '22023';
  end if;
  return query
    select p.id, p.poem_number, p.title, po.name_am, po.name_en, r.value
    from (
      select t.poem_id, case p_metric
        when 'views' then t.views
        when 'favorites' then t.favorites
        when 'shares' then t.shares
        else case when t.views >= v_min_views
             then round(100.0 * t.favorites / t.views, 1) end
      end::numeric as value
      from public.stats_poem_totals(p_from, p_to) t
    ) r
    join public.poems p on p.id = r.poem_id
    join public.poets po on po.id = p.poet_id
    where r.value > 0
    order by r.value desc, p.poem_number
    limit greatest(1, least(coalesce(p_limit, 10), 25));
end;
$$;

-- 12. Top poets. avg_favorites_per_poem needs at least 2 poems, the same
--     threshold as get_featured_poets().
create or replace function public.stats_top_poets(
  p_from timestamptz, p_to timestamptz, p_metric text, p_limit integer default 10
)
returns table (poet_id uuid, poet_name_am text, poet_name_en text, value numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_min_poems constant integer := 2;
begin
  perform public.stats_guard();
  perform public.stats_check_range(p_from, p_to);
  if p_metric is null or p_metric not in
     ('views', 'favorites', 'shares', 'poems_count', 'avg_favorites_per_poem') then
    raise exception 'Invalid metric.' using errcode = '22023';
  end if;
  return query
    select po.id, po.name_am, po.name_en, r.value
    from (
      select p.poet_id as pid, case p_metric
        when 'views' then sum(coalesce(t.views, 0))
        when 'favorites' then sum(coalesce(t.favorites, 0))
        when 'shares' then sum(coalesce(t.shares, 0))
        when 'poems_count' then count(*) filter (where p.created_at >= p_from)
        else case when count(*) >= v_min_poems
             then round(sum(coalesce(t.favorites, 0))::numeric / count(*), 1) end
      end::numeric as value
      from public.poems p
      left join public.stats_poem_totals(p_from, p_to) t on t.poem_id = p.id
      where p.created_at < p_to
      group by p.poet_id
    ) r
    join public.poets po on po.id = r.pid
    where r.value > 0
    order by r.value desc, po.name_am, po.id
    limit greatest(1, least(coalesce(p_limit, 10), 25));
end;
$$;

-- 13. Category mix. Null names = poems without a category.
create or replace function public.stats_category_mix(p_from timestamptz, p_to timestamptz)
returns table (
  category_name_am text, category_name_en text,
  poems bigint, views bigint, favorites bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  perform public.stats_check_range(p_from, p_to);
  return query
    select c.name_am, c.name_en,
           count(p.id) filter (where p.created_at >= p_from and p.created_at < p_to),
           coalesce(sum(t.views), 0)::bigint,
           coalesce(sum(t.favorites), 0)::bigint
    from public.categories c
    full join public.poems p on p.category_id = c.id
    left join public.stats_poem_totals(p_from, p_to) t on t.poem_id = p.id
    group by c.id, c.name_am, c.name_en
    order by 3 desc, 4 desc, 2;
end;
$$;

-- 14. Moderation performance. Queue numbers are "right now"; the rest covers
--     the range. Moderators are labelled by poet name or an anonymous number.
create or replace function public.stats_moderation(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.stats_guard();
  perform public.stats_check_range(p_from, p_to);
  return (
    with q as (
      select now() - s.created_at as age from public.poem_submissions s where s.status = 'pending'
    ), rv as (
      select s.status, s.reviewed_by, extract(epoch from s.reviewed_at - s.created_at) / 3600 as h
      from public.poem_submissions s
      where s.reviewed_at >= p_from and s.reviewed_at < p_to
    ), rp as (
      select r.resolved_by, extract(epoch from r.resolved_at - r.created_at) / 3600 as h
      from public.reports r where r.resolved_at >= p_from and r.resolved_at < p_to
    ), staff as (
      select p.id, po.name_am, po.name_en,
             row_number() over (order by p.created_at, p.id) as n
      from public.profiles p left join public.poets po on po.id = p.poet_id
      where p.role in ('moderator', 'admin', 'super_admin')
    ), work as (
      select staff.*,
             (select count(*) from rv where rv.reviewed_by = staff.id) as reviewed,
             (select count(*) from rp where rp.resolved_by = staff.id) as resolved
      from staff
    )
    select jsonb_build_object(
      'pending', (select count(*) from q),
      'ages', (select jsonb_build_object(
        'under_1d', count(*) filter (where age < interval '1 day'),
        'd1_3', count(*) filter (where age >= interval '1 day' and age < interval '3 days'),
        'd3_7', count(*) filter (where age >= interval '3 days' and age < interval '7 days'),
        'over_7d', count(*) filter (where age >= interval '7 days')) from q),
      'review_median_hours', (select round((percentile_cont(0.5) within group (order by h))::numeric, 1) from rv),
      'review_p90_hours', (select round((percentile_cont(0.9) within group (order by h))::numeric, 1) from rv),
      'approval_rate', (select round(100.0 * count(*) filter (where status = 'approved')
                                     / nullif(count(*), 0), 1) from rv),
      'report_median_hours', (select round((percentile_cont(0.5) within group (order by h))::numeric, 1) from rp),
      'moderators', coalesce((select jsonb_agg(jsonb_build_object(
          'number', n, 'poet_name_am', name_am, 'poet_name_en', name_en,
          'reviewed', reviewed, 'resolved', resolved)
          order by reviewed + resolved desc, n) from work), '[]'::jsonb)
    )
  );
end;
$$;

-- 15. Content health: counts only. poems_unviewed_30d is null until 30 days of
--     view tracking exist, because before that every poem would look unviewed.
create or replace function public.stats_content_health()
returns table (check_key text, value bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := public.stats_bucket('day', now());
begin
  perform public.stats_guard();
  return query
    select * from (values
      ('poems_without_category',
        (select count(*) from public.poems where category_id is null)),
      ('poets_without_poems',
        (select count(*) from public.poets po
          where not exists (select 1 from public.poems p where p.poet_id = po.id))),
      ('poems_unviewed_30d',
        case when (select min(day) from public.poem_view_daily) <= v_today - 30 then
          (select count(*) from public.poems p
            where p.created_at < now() - interval '30 days'
              and not exists (select 1 from public.poem_view_daily d
                               where d.poem_id = p.id and d.day > v_today - 30))
        end),
      ('duplicate_titles',
        (select coalesce(sum(n), 0)::bigint from (
          select count(*) as n from public.poems
          group by lower(btrim(title)) having count(*) > 1) d)),
      ('submissions_over_7d',
        (select count(*) from public.poem_submissions
          where status = 'pending' and created_at < now() - interval '7 days')),
      ('reports_over_7d',
        (select count(*) from public.reports
          where status = 'open' and created_at < now() - interval '7 days')),
      ('categories_missing_am',
        (select count(*) from public.categories where nullif(btrim(name_am), '') is null))
    ) as t (check_key, value);
end;
$$;

-- 16. Capacity against the Supabase free tier. UPDATE THE TWO CONSTANTS if the
--     project moves to another plan.
create or replace function public.stats_capacity()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_db_limit_bytes constant bigint := 500 * 1024 * 1024; -- 500 MB database
  v_mau_limit constant integer := 50000;                 -- monthly active users
begin
  perform public.stats_guard();
  return jsonb_build_object(
    'db_bytes', pg_database_size(current_database()),
    'db_limit_bytes', v_db_limit_bytes,
    'auth_users', (select count(*) from auth.users),
    'mau_limit', v_mau_limit,
    'tables', (select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'bytes', t.bytes)
                                         order by t.bytes desc), '[]'::jsonb)
      from (
        select n.nspname || '.' || c.relname as name, pg_total_relation_size(c.oid) as bytes
        from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname not in ('pg_catalog', 'information_schema')
        order by 2 desc limit 5
      ) t)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants: internal helpers get none; the rest are callable by signed-in users
-- and refuse everyone except the super admin.
-- ---------------------------------------------------------------------------
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as sig, p.proname
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'stats\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname not in ('stats_guard', 'stats_check_range', 'stats_bucket',
                         'stats_buckets', 'stats_period_values', 'stats_poem_totals') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end;
$$;
