-- Deterministic activity on top of reset.sql.
set session_replication_role = replica;

insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
select '00000000-0000-0000-0000-000000000000', ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  'authenticated', 'authenticated', 'reader' || n || '@example.test', now() - n * interval '1 day', now(),
  case when n % 3 = 0 then '{"provider":"google","providers":["google"]}' else '{"provider":"email","providers":["email"]}' end::jsonb, '{}'
from generate_series(4, 100) n;
insert into public.profiles (id, role, created_at)
select id, 'member', created_at from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id);

insert into public.poets (id, name_am, name_en, verified, created_by, created_at)
select ('00000000-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid, 'ገጣሚ ' || n, 'Poet ' || n, false,
  ('00000000-0000-4000-8000-' || lpad((n + 1)::text, 12, '0'))::uuid, now() - interval '100 days'
from generate_series(1, 8) n;
-- The moderator has a poet name, which is what search and stats show.
update public.profiles set poet_id = '00000000-0000-4000-9000-000000000001' where id = '00000000-0000-4000-8000-000000000002';
update public.profiles set poet_id = '00000000-0000-4000-9000-000000000003' where id = '00000000-0000-4000-8000-000000000004';

insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source, status, created_at, reviewed_at, reviewed_by, rejection_reason)
select ('00000000-0000-4000-a000-' || lpad(n::text, 12, '0'))::uuid,
  ('00000000-0000-4000-8000-' || lpad((3 + n % 6)::text, 12, '0'))::uuid,
  ('00000000-0000-4000-9000-' || lpad((1 + n % 8)::text, 12, '0'))::uuid,
  'የፍቅር ግጥም ' || n, E'የመጀመሪያ መስመር\nሁለተኛ መስመር',
  (select id from public.categories order by name_en offset n % 7 limit 1), 'e2e',
  s.status::public.request_status, s.at,
  case when s.status <> 'pending' then s.at + (n % 5 + 1) * interval '7 hours' end,
  case when s.status <> 'pending' then '00000000-0000-4000-8000-000000000002'::uuid end,
  case when s.status = 'rejected' then 'e2e' end
from generate_series(1, 60) n
cross join lateral (select now() - n * interval '40 hours' as at,
  case when n <= 5 then 'pending' when n % 6 = 0 then 'rejected' else 'approved' end as status) s;

insert into public.poems (id, poet_id, title, body, category_id, attribution_status, source, submitted_by, created_at)
select id, poet_id, title, body, category_id, 'community', source, submitted_by, reviewed_at
from public.poem_submissions where status = 'approved';

insert into public.poem_view_daily (poem_id, day, views)
select p.id, d::date, 1 + (p.poem_number * 7 + extract(day from d)::int * 3) % 9
from public.poems p, generate_series(greatest(p.created_at::date + 1, current_date - 90), (now() at time zone 'Africa/Addis_Ababa')::date, interval '1 day') d;
insert into public.poem_view_hourly (day, hour, views)
select day, h, 1 + (h * extract(isodow from day)::int) % 7 + case when h = 20 and extract(isodow from day) = 6 then 40 else 0 end
from (select distinct day from public.poem_view_daily) d, generate_series(6, 22) h;
insert into public.poem_share_daily (poem_id, day, shares)
select poem_id, day, 1 from public.poem_view_daily where views > 7;
insert into public.favorites (user_id, poem_id, created_at)
select u.id, p.id, greatest(p.created_at, u.created_at) + interval '1 hour'
from public.profiles u, public.poems p
where (extract(epoch from u.created_at)::bigint / 86400 + p.poem_number) % 9 = 0
  and greatest(p.created_at, u.created_at) < now() - interval '2 hours';
insert into public.user_activity_daily (user_id, day)
select u.id, d::date from public.profiles u,
  generate_series(greatest(u.created_at::date, current_date - 90), (now() at time zone 'Africa/Addis_Ababa')::date, interval '1 day') d
where (extract(epoch from u.created_at)::bigint / 86400 + extract(day from d)::int) % 4 = 0;
insert into public.reports (poem_id, reported_by, reason, status, resolved_by, resolved_at, created_at)
select id, submitted_by, 'e2e', case when poem_number % 3 = 0 then 'open' else 'resolved' end::public.report_status,
  case when poem_number % 3 <> 0 then '00000000-0000-4000-8000-000000000002'::uuid end,
  case when poem_number % 3 <> 0 then created_at + interval '30 hours' end, created_at + interval '3 hours'
from (select * from public.poems order by poem_number limit 9) p;
