begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(24);

-- a = member who once proposed a poet, b = other member, m = moderator.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'a@test.local'),
  ('00000000-0000-4000-8000-0000000000b1', 'b@test.local'),
  ('00000000-0000-4000-8000-0000000000c1', 'm@test.local');
update public.profiles set role = 'moderator' where id = '00000000-0000-4000-8000-0000000000c1';
insert into public.poets (id, name_am, bio, created_by) values
  ('00000000-0000-4000-8000-0000000000f1', 'የቀረበ ገጣሚ', 'original bio', '00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-0000000000f2', 'ያልተነበበ ገጣሚ', null, null);
insert into public.poems (id, poet_id, title, body, attribution_status, source, view_count) values
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000f1', 'most read', 'x', 'community', 't', 50),
  ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000f1', 'most loved', 'x', 'community', 't', 5),
  ('00000000-0000-4000-8000-0000000000d3', '00000000-0000-4000-8000-0000000000f1', 'disputed', 'x', 'disputed', 't', 100),
  ('00000000-0000-4000-8000-0000000000d4', '00000000-0000-4000-8000-0000000000f2', 'unread', 'x', 'community', 't', 0);
insert into public.favorites (user_id, poem_id) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000d2'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000d3'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000d3');

create function pg_temp.act_as(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
$$;
create temp table saved (first uuid, second uuid);
grant all on saved to authenticated;

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-0000000000a1');

-- Own poet details never touch a poet the caller merely proposed
insert into saved (first) values (public.upsert_my_poet_profile('እኔ', 'Me', 1990, 'my bio'));
select isnt((select first from saved), '00000000-0000-4000-8000-0000000000f1'::uuid, 'a new record is created');
select is((select name_am || '/' || bio from public.poets where id = '00000000-0000-4000-8000-0000000000f1'), 'የቀረበ ገጣሚ/original bio', 'the proposed poet is untouched');
select is((select poet_id from public.profiles where id = '00000000-0000-4000-8000-0000000000a1'), (select first from saved), 'the new record is linked');
update saved set second = public.upsert_my_poet_profile('እኔ ነኝ');
select is((select second from saved), (select first from saved), 'saving again updates the same record');
select is((select name_am from public.poets where id = (select first from saved)), 'እኔ ነኝ', 'the new name is stored');
select throws_ok($$select public.upsert_my_poet_profile('  ')$$, 'P0001', null, 'a name is required');

-- The link cannot be moved by hand
select throws_ok($$update public.profiles set poet_id = '00000000-0000-4000-8000-0000000000f2' where id = '00000000-0000-4000-8000-0000000000a1'$$, '42501', null, 'members cannot claim another poet');

-- Review fields are staff-only
create function pg_temp.submission(p_extra text, p_value text) returns text language sql as $$
  select format('insert into public.poem_submissions (submitted_by, poet_id, title, body, category_id, source%s)
    select %L, %L, ''t'', ''b'', id, ''s''%s from public.categories limit 1',
    p_extra, '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000f1', p_value);
$$;
select lives_ok(pg_temp.submission('', ''), 'a normal submission works');
select throws_ok(pg_temp.submission(', status', ', ''approved''::public.request_status'), '42501', null, 'cannot insert an approved submission');
select throws_ok(pg_temp.submission(', published_poem_id', ', ''00000000-0000-4000-8000-0000000000d1''::uuid'), '42501', null, 'cannot link a published poem');
select throws_ok($$update public.poem_submissions set reviewed_by = submitted_by where submitted_by = '00000000-0000-4000-8000-0000000000a1'$$, '42501', null, 'cannot name a reviewer');
select lives_ok($$update public.poem_submissions set title = 'edited' where submitted_by = '00000000-0000-4000-8000-0000000000a1'$$, 'editing a pending submission still works');
select throws_ok($$insert into public.reports (poem_id, reported_by, reason, status) values ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000a1', 'r', 'resolved')$$, '42501', null, 'cannot file a resolved report');
select throws_ok($$insert into public.reports (poem_id, reported_by, reason, former_attribution_status) values ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000a1', 'r', 'verified')$$, '42501', null, 'cannot choose the tag to restore');
select lives_ok($$insert into public.reports (poem_id, reported_by, reason) values ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000a1', 'r')$$, 'a normal report works');

-- Approval still publishes, once
select pg_temp.act_as('00000000-0000-4000-8000-0000000000c1');
select lives_ok($$select public.approve_poem_submission((select id from public.poem_submissions where title = 'edited'))$$, 'a moderator can approve');
select throws_ok($$select public.approve_poem_submission((select id from public.poem_submissions where title = 'edited'))$$, 'P0001', null, 'the same submission cannot be approved twice');

-- Poet highlights, as a signed-out visitor
reset role;
set local role anon;
select pg_temp.act_as(null);
select is((select count(*)::int from public.get_poet_highlights(array['00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000f1']::uuid[])), 1, 'repeated ids give one row');
select is((select views_count from public.get_poet_highlights(array['00000000-0000-4000-8000-0000000000f1']::uuid[])), 155::bigint, 'reads include every published poem');
select is((select top_poem_title || top_poem_likes from public.get_poet_highlights(array['00000000-0000-4000-8000-0000000000f1']::uuid[])), 'most loved1', 'likes beat reads and disputed poems are skipped');
select is((select top_poem_title from public.get_poet_highlights(array['00000000-0000-4000-8000-0000000000f2']::uuid[])), null, 'an unread poem is not a highlight');
select is((select count(*)::int from public.get_poet_highlights(null)), 0, 'null gives nothing');
select is((select id from public.list_poets('views_desc') limit 1), '00000000-0000-4000-8000-0000000000f1'::uuid, 'most read sorting');
select ok((select total_count from public.list_poets('poems_desc') limit 1) >= 2, 'other sorting still works');

select * from finish();
rollback;
