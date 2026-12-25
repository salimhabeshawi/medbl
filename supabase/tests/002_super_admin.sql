begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(45);

-- Fixtures: s = super admin, m = moderator, u = member, b = banned member.
insert into auth.users (id, email, created_at, raw_app_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'owner@test.local',  now() - interval '9 days', '{"provider":"email"}'),
  ('00000000-0000-4000-8000-00000000000b', 'mod@test.local',    now() - interval '8 days', '{"provider":"email"}'),
  ('00000000-0000-4000-8000-00000000000c', 'member@test.local', now() - interval '7 days', '{"provider":"google"}'),
  ('00000000-0000-4000-8000-00000000000d', 'banned@test.local', now() - interval '6 days', '{"provider":"email"}'),
  ('00000000-0000-4000-8000-00000000000e', 'per%cent_x@test.local', now() - interval '5 days', '{"provider":"email"}');
update public.profiles set role = 'super_admin' where id = '00000000-0000-4000-8000-00000000000a';
update public.profiles set role = 'moderator'   where id = '00000000-0000-4000-8000-00000000000b';
update public.profiles set banned_at = now(), banned_reason = 'x' where id = '00000000-0000-4000-8000-00000000000d';
insert into public.poets (id, name_am, name_en) values
  ('00000000-0000-4000-8000-0000000000f1', 'ሙከራ ገጣሚ', 'Zeta Testpoet');
update public.profiles set poet_id = '00000000-0000-4000-8000-0000000000f1'
  where id = '00000000-0000-4000-8000-00000000000c';

create function pg_temp.act_as(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
$$;

-- Privileges
select ok(not has_function_privilege('anon', 'public.search_users_for_admin(text,integer)', 'EXECUTE'), 'anon cannot search users');
select ok(not has_function_privilege('anon', 'public.recent_users_for_admin(integer)', 'EXECUTE'), 'anon cannot list recent users');
select ok(not has_function_privilege('anon', 'public.list_moderators()', 'EXECUTE'), 'anon cannot list moderators');
select ok(not has_function_privilege('anon', 'public.set_moderator(uuid,boolean)', 'EXECUTE'), 'anon cannot set moderators');
select ok(not has_function_privilege('authenticated', 'public.admin_user_rows(uuid[])', 'EXECUTE'), 'the internal row helper is not callable');
select ok(not has_function_privilege('authenticated', 'public.set_user_role(uuid,user_role)', 'EXECUTE'), 'legacy set_user_role is retired');
select is((select count(*)::int from pg_policies where policyname = 'profiles_update_admin_all'), 0, 'legacy admin update policy is gone');

-- One super admin only
select throws_ok($$update public.profiles set role = 'super_admin' where id = '00000000-0000-4000-8000-00000000000b'$$, '23505', null, 'a second super admin is impossible');

set local role authenticated;

-- Members and moderators are refused
select pg_temp.act_as('00000000-0000-4000-8000-00000000000c');
select is(public.is_staff(), false, 'member is not staff');
select throws_ok($$select * from public.search_users_for_admin('test')$$, '42501', null, 'member cannot search');
select throws_ok($$select * from public.recent_users_for_admin()$$, '42501', null, 'member cannot list recent');
select throws_ok($$select * from public.list_moderators()$$, '42501', null, 'member cannot list moderators');
select throws_ok($$select public.set_moderator('00000000-0000-4000-8000-00000000000c', true)$$, '42501', null, 'member cannot promote self');
select throws_ok($$update public.profiles set role = 'moderator' where id = '00000000-0000-4000-8000-00000000000c'$$, '42501', null, 'member cannot change own role directly');

select pg_temp.act_as('00000000-0000-4000-8000-00000000000b');
select is(public.is_staff(), true, 'moderator is staff');
select is(public.is_super_admin(), false, 'moderator is not super admin');
select throws_ok($$select * from public.search_users_for_admin('test')$$, '42501', null, 'moderator cannot search');
select throws_ok($$select * from public.recent_users_for_admin()$$, '42501', null, 'moderator cannot list recent');
select throws_ok($$select * from public.list_moderators()$$, '42501', null, 'moderator cannot list moderators');
select throws_ok($$select public.set_moderator('00000000-0000-4000-8000-00000000000c', true)$$, '42501', null, 'moderator cannot promote');
select throws_ok($$update public.profiles set role = 'super_admin' where id = '00000000-0000-4000-8000-00000000000b'$$, '42501', null, 'moderator cannot change own role directly');
select throws_ok($$select public.ban_user('00000000-0000-4000-8000-00000000000a', 'nope')$$, '42501', null, 'super admin cannot be banned');
update public.profiles set role = 'moderator' where id = '00000000-0000-4000-8000-00000000000c';
select is((select role::text from public.profiles where id = '00000000-0000-4000-8000-00000000000c'), 'member', 'moderator direct update of another role has no effect');

-- Super admin: direct updates are refused too
select pg_temp.act_as('00000000-0000-4000-8000-00000000000a');
select is(public.is_staff() and public.is_super_admin(), true, 'super admin is staff');
select throws_ok($$update public.profiles set role = 'member' where id = '00000000-0000-4000-8000-00000000000a'$$, '42501', null, 'super admin cannot change own role directly');
update public.profiles set role = 'moderator' where id = '00000000-0000-4000-8000-00000000000c';
select is((select role::text from public.profiles where id = '00000000-0000-4000-8000-00000000000c'), 'member', 'super admin direct update of another role has no effect');
select throws_ok($$select public.delete_my_account()$$, '42501', null, 'super admin cannot self-delete');

-- set_moderator refusals
select throws_ok($$select public.set_moderator('00000000-0000-4000-8000-00000000000a', false)$$, '42501', null, 'the super admin cannot be demoted');
select throws_ok($$select public.set_moderator('00000000-0000-4000-8000-00000000000d', true)$$, 'P0001', null, 'banned users cannot be promoted');
select throws_ok($$select public.set_moderator('00000000-0000-4000-8000-0000000000ff', true)$$, 'P0002', null, 'unknown users cannot be promoted');

-- Promote / demote, idempotent and audited
select is(public.set_moderator('00000000-0000-4000-8000-00000000000c', true)::text, 'moderator', 'promote');
select is(public.set_moderator('00000000-0000-4000-8000-00000000000c', true)::text, 'moderator', 'promote is idempotent');
select throws_ok($$update public.profiles set role = 'member' where id = '00000000-0000-4000-8000-00000000000a'$$, '42501', null, 'the role-change flag does not leak past set_moderator()');
select is((select count(*)::int from public.list_moderators()), 3, 'list_moderators returns staff');
select is((select role::text from public.list_moderators() limit 1), 'super_admin', 'the super admin is listed first');
select isnt((select moderator_since from public.list_moderators() where email = 'member@test.local'), null, 'moderator since comes from the audit log');
select is((select count(*)::int from public.audit_log where table_name = 'profiles'
  and row_id = '00000000-0000-4000-8000-00000000000c'
  and actor_id = '00000000-0000-4000-8000-00000000000a'
  and old_row ->> 'role' = 'member' and new_row ->> 'role' = 'moderator'), 1, 'one audit row per real change');
select is(public.set_moderator('00000000-0000-4000-8000-00000000000c', false)::text, 'member', 'demote');

-- Search
select is((select email from public.search_users_for_admin('MEMBER@test.local')), 'member@test.local', 'search by email ignores case');
select is((select email from public.search_users_for_admin('zeta test')), 'member@test.local', 'search by Latin poet name');
select is((select email from public.search_users_for_admin('ሙከራ')), 'member@test.local', 'search by Amharic poet name');
select is((select count(*)::int from public.search_users_for_admin('m')), 0, 'one character returns nothing');
select is((select count(*)::int from public.search_users_for_admin('%%')), 0, 'wildcards do not match everything');
select is((select array_agg(email) from public.search_users_for_admin('r%c')), array['per%cent_x@test.local'], 'percent is matched literally');
select is((select count(*)::int from public.search_users_for_admin('''; drop table x; --\')), 0, 'quotes and backslashes are safe');

select * from finish();
rollback;
