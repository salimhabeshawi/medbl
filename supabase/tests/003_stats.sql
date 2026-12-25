begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();

create function pg_temp.act_as(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
$$;
create temp table calls (name text, sql text);
insert into calls values
  ('stats_meta', $$select * from public.stats_meta()$$),
  ('stats_kpis', $$select * from public.stats_kpis('2020-01-01+03','2020-01-08+03')$$),
  ('stats_signups_series', $$select * from public.stats_signups_series('2020-01-01+03','2020-01-08+03','day')$$),
  ('stats_growth_cumulative', $$select * from public.stats_growth_cumulative('2020-01-01+03','2020-01-08+03','day')$$),
  ('stats_activity_series', $$select * from public.stats_activity_series('2020-01-01+03','2020-01-08+03','day')$$),
  ('stats_submissions_series', $$select * from public.stats_submissions_series('2020-01-01+03','2020-01-08+03','day')$$),
  ('stats_reports_series', $$select * from public.stats_reports_series('2020-01-01+03','2020-01-08+03','day')$$),
  ('stats_stickiness', $$select * from public.stats_stickiness('2020-01-01+03','2020-01-08+03')$$),
  ('stats_funnel', $$select * from public.stats_funnel('2020-01-01+03','2020-01-08+03')$$),
  ('stats_cohorts', $$select * from public.stats_cohorts(4)$$),
  ('stats_heatmap_weekday_hour', $$select * from public.stats_heatmap_weekday_hour('2020-01-01+03','2020-01-08+03')$$),
  ('stats_top_poems', $$select * from public.stats_top_poems('2020-01-01+03','2020-01-08+03','views',5)$$),
  ('stats_top_poets', $$select * from public.stats_top_poets('2020-01-01+03','2020-01-08+03','views',5)$$),
  ('stats_category_mix', $$select * from public.stats_category_mix('2020-01-01+03','2020-01-08+03')$$),
  ('stats_moderation', $$select public.stats_moderation('2020-01-01+03','2020-01-08+03')$$),
  ('stats_content_health', $$select * from public.stats_content_health()$$),
  ('stats_capacity', $$select public.stats_capacity()$$);
grant select on calls to anon, authenticated;

-- Fixtures. 2021-03-07 is a Sunday; 22:00 UTC that day is Monday 01:00 in Addis.
insert into auth.users (id, email, created_at, raw_app_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'owner@test.local',  '2021-03-07 22:00+00', '{"provider":"email"}'),
  ('00000000-0000-4000-8000-00000000000b', 'mod@test.local',    '2021-03-09 23:30+00', '{"provider":"google"}'),
  ('00000000-0000-4000-8000-00000000000c', 'member@test.local', '2021-03-09 08:00+00', '{"provider":"google"}');
update public.profiles set role = 'super_admin' where id = '00000000-0000-4000-8000-00000000000a';
update public.profiles set role = 'moderator'   where id = '00000000-0000-4000-8000-00000000000b';
insert into public.poets (id, name_am, name_en) values
  ('00000000-0000-4000-8000-0000000000f1', 'ሀ', 'Own'), ('00000000-0000-4000-8000-0000000000f2', 'ለ', 'Other');
update public.profiles set poet_id = '00000000-0000-4000-8000-0000000000f1' where id = '00000000-0000-4000-8000-00000000000c';
insert into public.poems (id, poet_id, title, body, created_at) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000f1', 'Stat One', 'b', '2021-03-10 09:00+00'),
  ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000f1', 'Stat Two', 'b', '2021-03-11 09:00+00');
insert into public.poem_submissions (id, submitted_by, poet_id, title, body, source, category_id, created_at, status, reviewed_by, reviewed_at)
select v.id::uuid, '00000000-0000-4000-8000-00000000000c', v.poet::uuid, 't', 'b', 's',
       (select id from public.categories limit 1), v.c::timestamptz, v.st::public.request_status,
       v.rb::uuid, v.r::timestamptz
from (values
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000f1', '2021-03-08 09:00+00', 'approved', '00000000-0000-4000-8000-00000000000b', '2021-03-08 19:00+00'),
  ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000f2', '2021-03-08 09:00+00', 'rejected', '00000000-0000-4000-8000-00000000000b', '2021-03-10 09:00+00'),
  ('00000000-0000-4000-8000-0000000000d3', '00000000-0000-4000-8000-0000000000f2', '2021-03-09 09:00+00', 'pending', null, null)
) v (id, poet, c, st, rb, r);
insert into public.poem_view_daily values
  ('00000000-0000-4000-8000-0000000000e1', '2021-03-10', 40), ('00000000-0000-4000-8000-0000000000e2', '2021-03-10', 5);
insert into public.poem_view_hourly values ('2021-03-10', 14, 45);
insert into public.favorites (user_id, poem_id, created_at) values
  ('00000000-0000-4000-8000-00000000000c', '00000000-0000-4000-8000-0000000000e1', '2021-03-10 10:00+00'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000e2', '2021-03-10 10:00+00');
insert into public.user_activity_daily values
  ('00000000-0000-4000-8000-00000000000c', '2021-03-08'), ('00000000-0000-4000-8000-00000000000c', '2021-03-10'),
  ('00000000-0000-4000-8000-00000000000b', '2021-03-10');

-- Tables and helpers are unreachable for clients
select ok(not has_table_privilege(r, t, p), format('%s has no %s on %s', r, p, t))
from unnest(array['anon','authenticated']) r,
     unnest(array['public.poem_view_daily','public.poem_share_daily','public.user_activity_daily','public.poem_view_hourly']) t,
     unnest(array['SELECT','INSERT','UPDATE','DELETE']) p;
select ok(not has_function_privilege('authenticated', p.oid, 'EXECUTE'), p.proname || ' is internal')
from pg_proc p where p.pronamespace = 'public'::regnamespace
 and p.proname in ('stats_guard','stats_check_range','stats_bucket','stats_buckets','stats_period_values','stats_poem_totals');
select ok(not has_function_privilege('anon', p.oid, 'EXECUTE'), 'anon cannot execute ' || p.proname)
from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'stats\_%';
select is((select count(*)::int from calls), (select count(*)::int from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.proname like 'stats\_%'
    and has_function_privilege('authenticated', p.oid, 'EXECUTE')), 'every callable stats function is covered here');

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-00000000000c');
select throws_ok(sql, 'P0002', 'not found', name || ' refuses a member') from calls;
select pg_temp.act_as('00000000-0000-4000-8000-00000000000b');
select throws_ok(sql, 'P0002', 'not found', name || ' refuses a moderator') from calls;
select pg_temp.act_as('00000000-0000-4000-8000-00000000000a');
select lives_ok(sql, name || ' works for the super admin') from calls;

-- Validation
select throws_ok($$select * from public.stats_activity_series('2021-01-01','2021-01-02','hour')$$, '22023', null, 'unknown granularity is refused');
select throws_ok($$select * from public.stats_activity_series('2021-01-01','2021-01-02',null)$$, '22023', null, 'null granularity is refused');
select throws_ok($$select * from public.stats_activity_series('2021-01-02','2021-01-01','day')$$, '22023', null, 'a reversed range is refused');
select throws_ok($$select * from public.stats_activity_series('2019-01-01','2021-01-01','day')$$, '22023', null, 'more than 400 buckets are refused');
select throws_ok($$select * from public.stats_activity_series('-infinity','infinity','year')$$, '22023', null, 'an infinite range is refused');
select throws_ok($$select * from public.stats_top_poems('2021-01-01','2021-01-02','title')$$, '22023', null, 'unknown metric is refused');

-- Gap-free zeros
select results_eq($$select count(*)::int, sum(views)::int, sum(active_users)::int from public.stats_activity_series('2020-01-01+03','2020-01-31+03','day')$$,
  $$values (30, 0, 0)$$, 'an empty range returns zero rows, not nulls');
select is((select count(*)::int from public.stats_kpis('2020-01-01+03','2020-01-08+03')
  where metric <> 'approval_rate' and current_value is null), 0, 'empty KPIs are zero, not null');

-- Time zone edges
select is((select total::int from public.stats_signups_series('2021-03-08+03','2021-03-15+03','day') where bucket = '2021-03-10'), 1, '23:30 UTC lands on the next Addis day');
select is((select total::int from public.stats_signups_series('2021-03-01+03','2021-03-15+03','week') where bucket = '2021-03-08'), 3, 'Sunday 22:00 UTC belongs to Monday''s week');
select is((select total::int from public.stats_signups_series('2021-03-01+03','2021-03-15+03','week') where bucket = '2021-03-01'), 0, 'and not to the week before');

-- Values, over the fixture week
create function pg_temp.kpi(p text) returns numeric language sql as $$
  select current_value from public.stats_kpis('2021-03-08+03','2021-03-15+03') where metric = p $$;
select is(pg_temp.kpi('new_users'), 3::numeric, 'KPI new users');
select is(pg_temp.kpi('active_users'), 2::numeric, 'KPI active users are distinct');
select is(pg_temp.kpi('views'), 45::numeric, 'KPI views');
select is(pg_temp.kpi('favorites'), 2::numeric, 'KPI favorites');
select is(pg_temp.kpi('approval_rate'), 50.0, 'KPI approval rate');
select is((select delta_pct from public.stats_kpis('2021-03-08+03','2021-03-15+03') where metric = 'views'), null, 'delta is null when the previous value is 0');
select is((select google::int from public.stats_signups_series('2021-03-01+03','2021-04-01+03','month')), 2, 'provider split');
select results_eq($$select received::int, approved::int, rejected::int, pending_at_end::int, own_poem::int, other_poet::int
  from public.stats_submissions_series('2021-03-08+03','2021-03-11+03','day')$$,
  $$values (2,1,0,1,1,1), (1,0,0,2,0,1), (0,0,1,1,0,0)$$, 'submission flow and queue size');
select results_eq($$select dau::int, wau::int, mau::int from public.stats_stickiness('2021-03-08+03','2021-03-18+03')
  where bucket in ('2021-03-08','2021-03-09','2021-03-10','2021-03-16','2021-03-17')$$,
  $$values (1,1,1), (0,1,1), (2,2,2), (0,2,2), (0,0,2)$$, 'DAU / WAU / MAU windows');
select results_eq($$select users::int from public.stats_funnel('2021-03-08+03','2021-03-15+03')$$, $$values (3),(2),(1),(1)$$, 'funnel');
select is((select views::int from public.stats_heatmap_weekday_hour('2021-03-08+03','2021-03-15+03') where weekday = 3 and hour = 14), 45, 'heatmap cell');
select is((select count(*)::int from public.stats_heatmap_weekday_hour('2021-03-08+03','2021-03-15+03')), 168, 'heatmap is 7 x 24');
select results_eq($$select title, value from public.stats_top_poems('2021-03-08+03','2021-03-15+03','favorite_rate',10)$$,
  $$values ('Stat One', 2.5)$$, 'favorite rate needs 20 views');
select is((select value from public.stats_top_poets('2021-03-08+03','2021-03-15+03','avg_favorites_per_poem',10)), 1.0, 'average favorites per poem');
select is((select (public.stats_moderation('2021-03-08+03','2021-03-15+03') ->> 'review_median_hours')::numeric), 29.0, 'median review time');
select is((select value from public.stats_content_health() where check_key = 'submissions_over_7d'), 1::bigint, 'stale submissions');

-- No emails anywhere in the output
create function pg_temp.dump_calls() returns text language plpgsql as $$
declare r record; v text; acc text := '';
begin
  for r in select * from calls loop
    execute 'select coalesce(string_agg(t::text, '' ''), '''') from (' || replace(replace(r.sql, '2020-01-01', '2021-03-01'), '2020-01-08', '2021-03-15') || ') t' into v;
    acc := acc || v;
  end loop;
  return acc;
end $$;
select ok(position('@' in pg_temp.dump_calls()) = 0, 'no stats function returns an email');

-- Tracking
select pg_temp.act_as('00000000-0000-4000-8000-00000000000c');
select lives_ok($$select public.touch_user_activity(), public.touch_user_activity()$$, 'touching twice is fine');
select lives_ok($$select public.increment_poem_view('00000000-0000-4000-8000-0000000000e1')$$, 'a view is recorded');
select lives_ok($$select public.increment_poem_view('00000000-0000-4000-8000-0000000000ff')$$, 'an unknown poem is a no-op');
select is(public.record_poem_share('00000000-0000-4000-8000-0000000000e1'), true, 'a share is recorded');
select is(public.record_poem_share('00000000-0000-4000-8000-0000000000ff'), false, 'an unknown poem cannot be shared');
select is(public.record_poem_share('00000000-0000-4000-8000-0000000000d3'), false, 'a pending submission cannot be shared');
select is((select count(*) filter (where public.record_poem_share('00000000-0000-4000-8000-0000000000e1'))::int from generate_series(1, 15)), 9, 'ten shares per user, poem and day');

-- Clients cannot forge review timestamps
insert into public.poem_submissions (id, submitted_by, poet_id, title, body, source, category_id, reviewed_at)
select '00000000-0000-4000-8000-0000000000d9', '00000000-0000-4000-8000-00000000000c', '00000000-0000-4000-8000-0000000000f1', 't', 'b', 's', id, '2021-01-01'
from public.categories limit 1;
update public.poem_submissions set reviewed_at = '2021-01-01' where id = '00000000-0000-4000-8000-0000000000d9';
select is((select reviewed_at from public.poem_submissions where id = '00000000-0000-4000-8000-0000000000d9'), null, 'reviewed_at cannot be set by the submitter');
select pg_temp.act_as('00000000-0000-4000-8000-00000000000b');
update public.poem_submissions set status = 'rejected', rejection_reason = 'x' where id = '00000000-0000-4000-8000-0000000000d9';
select isnt((select reviewed_at from public.poem_submissions where id = '00000000-0000-4000-8000-0000000000d9'), null, 'reviewed_at is stamped on review');
insert into public.reports (id, poem_id, reported_by, reason) values
  ('00000000-0000-4000-8000-0000000000c9', '00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000b', 'r');
update public.reports set status = 'resolved', resolved_by = '00000000-0000-4000-8000-00000000000b' where id = '00000000-0000-4000-8000-0000000000c9';
select isnt((select resolved_at from public.reports where id = '00000000-0000-4000-8000-0000000000c9'), null, 'resolved_at is stamped on resolution');

reset role;
select is((select count(*)::int from public.user_activity_daily where day > '2022-01-01'), 1, 'one activity row per user per day');
select is((select sum(views)::int from public.poem_view_daily where day > '2022-01-01'), 1, 'one view, one daily count');
select is((select sum(views)::int from public.poem_view_hourly where day > '2022-01-01'), 1, 'one view, one hourly count');
select is((select view_count from public.poems where id = '00000000-0000-4000-8000-0000000000e1'), 1, 'the existing counter still moves');
select is((select sum(shares)::int from public.poem_share_daily), 10, 'capped shares are not counted');

select * from finish();
rollback;
