-- Deterministic activity on top of reset.sql.
set session_replication_role = replica;

insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
select '00000000-0000-0000-0000-000000000000', ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  'authenticated', 'authenticated', 'reader' || n || '@example.test', now() - n * interval '1 day', now(),
  case when n % 3 = 0 then '{"provider":"google","providers":["google"]}' else '{"provider":"email","providers":["email"]}' end::jsonb, '{}'
from generate_series(4, 100) n;
insert into public.profiles (id, role, created_at)
select id, 'member', created_at from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id);

-- Poets and poems need their slug and search triggers.
set session_replication_role = origin;
insert into public.poets (id, name_am, name_en, verified, created_by, created_at)
select ('00000000-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid, 'ገጣሚ ' || n, 'Poet ' || n, false,
  ('00000000-0000-4000-8000-' || lpad((n + 1)::text, 12, '0'))::uuid, now() - interval '100 days'
from generate_series(1, 8) n;
set session_replication_role = replica;
-- The moderator has a poet name, which is what search and stats show.
update public.profiles set poet_id = '00000000-0000-4000-9000-000000000001' where id = '00000000-0000-4000-8000-000000000002';
update public.profiles set poet_id = '00000000-0000-4000-9000-000000000003' where id = '00000000-0000-4000-8000-000000000004';

insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source, status, created_at, reviewed_at, reviewed_by, rejection_reason)
select ('00000000-0000-4000-a000-' || lpad(n::text, 12, '0'))::uuid,
  ('00000000-0000-4000-8000-' || lpad((3 + n % 6)::text, 12, '0'))::uuid,
  ('00000000-0000-4000-9000-' || lpad((1 + n % 8)::text, 12, '0'))::uuid,
  'የፍቅር ግጥም ' || n, E'የመጀመሪያ መስመር ቁጥር ' || n || E'\nሁለተኛ መስመር',
  (select id from public.categories order by name_en offset n % 7 limit 1), 'e2e',
  s.status::public.request_status, s.at,
  case when s.status <> 'pending' then s.at + (n % 5 + 1) * interval '7 hours' end,
  case when s.status <> 'pending' then '00000000-0000-4000-8000-000000000002'::uuid end,
  case when s.status = 'rejected' then 'e2e' end
from generate_series(1, 60) n
cross join lateral (select now() - n * interval '40 hours' as at,
  case when n <= 5 then 'pending' when n % 6 = 0 then 'rejected' else 'approved' end as status) s;

set session_replication_role = origin;
insert into public.poems (id, poet_id, title, body, category_id, attribution_status, source, submitted_by, created_at)
select id, poet_id, title, body, category_id, 'community', source, submitted_by, reviewed_at
from public.poem_submissions where status = 'approved';
set session_replication_role = replica;
truncate public.audit_log;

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

-- Pages that search engines read: a long title, a poem without one, several
-- stanzas, and a published copy. They belong to a poet of their own, so the
-- figures checked by other specs do not depend on them.
set session_replication_role = origin;
insert into public.poets (id, name_am, name_en, bio, verified, created_by)
values ('00000000-0000-4000-9000-0000000000f1', 'ሐይሉ ሙከራ', 'Hailu Mukera', 'ለሙከራ የተፈጠረ ገጣሚ። በእውነት የለም።', true, '00000000-0000-4000-8000-000000000005');
insert into public.poems (id, poet_id, title, body, category_id, attribution_status, source, created_at)
select ('00000000-0000-4000-b000-' || lpad(v.n::text, 12, '0'))::uuid, '00000000-0000-4000-9000-0000000000f1', v.title, v.body,
  (select id from public.categories where name_en = 'Nature'), 'community', 'e2e', now() - interval '200 days'
from (values
  (1, 'የጸሐይ መውጫ', E'ሠላም ለምድራችን ይሁን፣ ዝናብም ይዝነብላት\nአበባዋ ይፍካ፣ ወንዟም በደስታ ይሙላት\n\nኃይለኛው ንፋስ አልፎ ሲነጋጋ ሰማዩ\nዓይኖቼ በተስፋ ጎህ ሲቀድ ያያሉ'),
  (2, 'ርዕስ አልባ', E'በተራራው ጫፍ ላይ ብቻዬን ቆሜ ሳለሁ\nየሩቅ መንደር ጭስ ወደ ሰማይ አየሁ'),
  (3, 'ይህ በጣም ረጅም ርዕስ ያለው ግጥም ሲሆን በማጋሪያ ምስል ላይ ከሳጥኑ ሳይወጣ በትክክል መታየቱን ለማረጋገጥ የተጻፈ የሙከራ ርዕስ ነው እንጂ እውነተኛ ግጥም አይደለም', E'ረጅም ስንኝ ያለው ግጥም በማጋሪያ ምስል ላይ ሲቀመጥ ቃላቱ ሳይቆራረጡ በሥርዓት ወደ ሚቀጥለው መስመር መውረድ ይኖርባቸዋል ብለን እናምናለን\nሁለተኛው አጭር ነው'),
  (4, 'የፀሀይ መውጫ (ቅጂ)', E'ሰላም ለምድራችን ይሁን ዝናብም ይዝነብላት\nአበባዋ ይፍካ ወንዟም በደስታ ይሙላት')
) v (n, title, body) order by v.n;
update public.poems set canonical_poem_id = '00000000-0000-4000-b000-000000000001' where id = '00000000-0000-4000-b000-000000000004';
truncate public.audit_log;
