-- Local stack only (tests/e2e/db.ts checks the host).
set session_replication_role = replica;

truncate public.poem_view_daily, public.poem_share_daily, public.user_activity_daily,
  public.poem_view_hourly, public.rate_limits, public.audit_log, public.favorites,
  public.reports, public.poems, public.poem_submissions cascade;
update public.profiles set poet_id = null;
delete from public.poets where created_by is not null;
truncate public.slug_redirects, public.poem_fingerprints, public.repeat_pairs;
-- An interrupted run leaves its category behind.
delete from public.categories where name_en = 'Zz e2e';
update public.categories set slug = 'history', description_am = null where name_en = 'History';
delete from public.profiles;
delete from auth.identities;
delete from auth.sessions;
delete from auth.users;

create temp table people (n int, email text, role public.user_role, created_at timestamptz);
insert into people values
  (1, 'owner@example.test', 'super_admin', now() - interval '130 days'),
  (2, 'moderator@example.test', 'moderator', now() - interval '120 days'),
  (3, 'member@example.test', 'member', now() - interval '110 days');

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000', ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  'authenticated', 'authenticated', email, extensions.crypt('e2e-password-1', extensions.gen_salt('bf', 6)),
  created_at, created_at, created_at, '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''
from people;
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select u.id::text, u.id, jsonb_build_object('sub', u.id, 'email', u.email), 'email', u.created_at, u.created_at
from auth.users u;
insert into public.profiles (id, role, created_at)
select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, role, created_at from people;
