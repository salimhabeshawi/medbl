begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(47);

-- a = poet with a star, b = another member with a poet, c = moderator, d = plain member.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'a@test.local'),
  ('00000000-0000-4000-8000-0000000000b1', 'b@test.local'),
  ('00000000-0000-4000-8000-0000000000c1', 'm@test.local'),
  ('00000000-0000-4000-8000-0000000000d1', 'd@test.local');
update public.profiles set role = 'moderator' where id = '00000000-0000-4000-8000-0000000000c1';
insert into public.poets (id, name_am, name_en, slug, bio, verified, created_by) values
  ('00000000-0000-4000-8000-0000000000f1', 'ሀገሬ ሙከራ', 'Hagere Mukera', 'hagere', null, true, '00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-0000000000f2', 'ሐገሬ ሙከራ', null, 'hagere-old', 'bio', false, null),
  ('00000000-0000-4000-8000-0000000000f3', 'ሌላ ገጣሚ', 'Other', 'other', null, false, '00000000-0000-4000-8000-0000000000b1');
update public.profiles set poet_id = '00000000-0000-4000-8000-0000000000f1' where id = '00000000-0000-4000-8000-0000000000a1';
update public.profiles set poet_id = '00000000-0000-4000-8000-0000000000f3' where id = '00000000-0000-4000-8000-0000000000b1';
insert into public.poems (id, poet_id, title, body, attribution_status, source, submitted_by) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000f2', 'one', 'x', 'verified', 's', '00000000-0000-4000-8000-0000000000d1'),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000f2', 'two', 'x', 'community', 's', '00000000-0000-4000-8000-0000000000d1');
insert into public.reports (id, poem_id, reported_by, reason) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', 'r'),
  ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000b1', 'r'),
  ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000b1', 'r');
insert into public.poem_submissions (submitted_by, poet_id, title, body, category_id, source)
  select '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000f2', 'waiting', 'x', id, 's' from public.categories limit 1;

create function pg_temp.act_as(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
$$;
create function pg_temp.star() returns text language sql as $$
  select verified::text || '/' || (reverify_since is not null)::text from public.poets where id = '00000000-0000-4000-8000-0000000000f1';
$$;

-- Only staff
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-0000000000d1');
select throws_ok($$select public.resolve_report('00000000-0000-4000-8000-0000000000e3')$$, '42501', null, 'members cannot resolve');
select throws_ok($$select public.republish_poem('00000000-0000-4000-8000-000000000001')$$, '42501', null, 'members cannot republish');
select throws_ok($$select public.update_published_poem('00000000-0000-4000-8000-000000000001','t','b',null,null,'s','00000000-0000-4000-8000-0000000000f1','community')$$, '42501', null, 'members cannot edit poems');
select throws_ok($$select * from public.list_poets_for_staff()$$, '42501', null, 'members cannot list poets for staff');
select throws_ok($$select public.update_poet('00000000-0000-4000-8000-0000000000f1','x',null,null,null)$$, '42501', null, 'members cannot edit poets');
select throws_ok($$select public.set_poet_verified('00000000-0000-4000-8000-0000000000f3', true)$$, '42501', null, 'members cannot verify');
select throws_ok($$select public.merge_poets('00000000-0000-4000-8000-0000000000f1','00000000-0000-4000-8000-0000000000f2')$$, '42501', null, 'members cannot join poets');
select throws_ok($$select public.remove_member_poems('00000000-0000-4000-8000-0000000000d1','r')$$, '42501', null, 'members cannot remove poems');
select throws_ok($$select * from public.list_audit_log()$$, '42501', null, 'members cannot read the log');

-- The star
select pg_temp.act_as('00000000-0000-4000-8000-0000000000a1');
select public.upsert_my_poet_profile('ሀገሬ ሙከራ', 'Hagere Mukera', 1990, 'new bio');
select is(pg_temp.star(), 'true/false', 'a new biography keeps the star');
select public.upsert_my_poet_profile('ታዋቂ ገጣሚ', 'Hagere Mukera', 1990, 'new bio');
select is(pg_temp.star(), 'false/true', 'a new name pauses it');
select public.upsert_my_poet_profile('ሀገሬ ሙከራ', 'Hagere Mukera', 1990, 'new bio');
select is(pg_temp.star(), 'false/true', 'changing it back does not return it');
select pg_temp.act_as('00000000-0000-4000-8000-0000000000c1');
select is((select string_agg(id::text, ',') from public.list_poets_for_staff(null, 'paused')), '00000000-0000-4000-8000-0000000000f1', 'moderators see who is waiting');
select public.set_poet_verified('00000000-0000-4000-8000-0000000000f1', true);
select is(pg_temp.star(), 'true/false', 'a moderator verifies again');
select public.update_poet('00000000-0000-4000-8000-0000000000f1', 'ሀገሬ ሙከራ', 'Hagere M.', 1990, '');
select is(pg_temp.star(), 'true/false', 'a correction by staff keeps the star');
select ok((select count(*) from public.list_poets_for_staff('hagere')) >= 1, 'poets can be searched');
select throws_ok($$select public.update_poet((select id from public.poets where name_en = 'Folk poetry'), 'x', null, null, null)$$, '22023', null, 'folk poetry is protected');

-- Reports
select lives_ok($$select public.resolve_report('00000000-0000-4000-8000-0000000000e3')$$, 'a false report is dismissed');
select is((select status::text || resolved_by::text from public.reports where id = '00000000-0000-4000-8000-0000000000e3'), 'resolved00000000-0000-4000-8000-0000000000c1', 'and says by whom');
select is((select attribution_status::text from public.poems where id = '00000000-0000-4000-8000-000000000002'), 'community', 'the poem is untouched');
select throws_ok($$select public.resolve_report('00000000-0000-4000-8000-0000000000e3')$$, 'P0002', null, 'only once');
update public.poems set attribution_status = 'disputed' where id = '00000000-0000-4000-8000-000000000001';
update public.reports set former_attribution_status = 'verified' where id = '00000000-0000-4000-8000-0000000000e1';
select throws_ok($$select public.resolve_report('00000000-0000-4000-8000-0000000000e2')$$, '22023', null, 'a disputed poem needs a decision');
select public.update_published_poem('00000000-0000-4000-8000-000000000001','one','x',null,null,'s','00000000-0000-4000-8000-0000000000f2','community');
select is((select attribution_status::text from public.poems where id = '00000000-0000-4000-8000-000000000001'), 'disputed', 'editing does not end a dispute');
select lives_ok($$select public.republish_poem('00000000-0000-4000-8000-000000000001')$$, 'republish');
select is((select attribution_status::text from public.poems where id = '00000000-0000-4000-8000-000000000001'), 'verified', 'the former tag is back');
select is((select count(*)::int from public.reports where poem_id = '00000000-0000-4000-8000-000000000001' and status = 'open'), 0, 'all reports are closed');

-- Editing a published poem
create temp table address as select poem_number, slug from public.poems where id = '00000000-0000-4000-8000-000000000001';
select lives_ok($$select public.update_published_poem('00000000-0000-4000-8000-000000000001','better title','better text',null,'{a}','s','00000000-0000-4000-8000-0000000000f2','community')$$, 'a moderator corrects a poem');
select is((select row(poem_number, slug)::text from public.poems where id = '00000000-0000-4000-8000-000000000001'), (select row(poem_number, slug)::text from address), 'number and address stay');
select throws_ok($$select public.update_published_poem('00000000-0000-4000-8000-000000000001',' ','x',null,null,'s','00000000-0000-4000-8000-0000000000f2','community')$$, '23514', null, 'an empty title is refused');

-- Joining poets
select public.remove_poem('00000000-0000-4000-8000-000000000002', 'r');
select throws_ok($$select public.merge_poets('00000000-0000-4000-8000-0000000000f1','00000000-0000-4000-8000-0000000000f3')$$, '23505', null, 'two members are never joined');
select throws_ok($$select public.merge_poets('00000000-0000-4000-8000-0000000000f1','00000000-0000-4000-8000-0000000000f1')$$, '22023', null, 'a poet is not joined with itself');
select throws_ok($$select public.merge_poets('00000000-0000-4000-8000-0000000000f1',(select id from public.poets where name_en = 'Folk poetry'))$$, '22023', null, 'folk poetry is never joined');
select lives_ok($$select public.merge_poets('00000000-0000-4000-8000-0000000000f1','00000000-0000-4000-8000-0000000000f2')$$, 'duplicates are joined');
select is((select count(*)::int from public.poets where id = '00000000-0000-4000-8000-0000000000f2'), 0, 'the duplicate is gone');
select is((select poet_id from public.poems where id = '00000000-0000-4000-8000-000000000001'), '00000000-0000-4000-8000-0000000000f1'::uuid, 'its poems moved');
select is((select poet_id from public.poem_submissions where title = 'waiting'), '00000000-0000-4000-8000-0000000000f1'::uuid, 'its waiting poems moved');
select is((select target_id from public.slug_redirects where old_slug = 'hagere-old'), '00000000-0000-4000-8000-0000000000f1'::uuid, 'its address leads to the kept poet');
select is((select bio from public.poets where id = '00000000-0000-4000-8000-0000000000f1'), 'bio', 'missing details are filled in');
select lives_ok($$select public.restore_poem('00000000-0000-4000-8000-000000000002')$$, 'its removed poem can be restored');
select is((select poet_id from public.poems where id = '00000000-0000-4000-8000-000000000002'), '00000000-0000-4000-8000-0000000000f1'::uuid, 'under the kept poet');

-- Bans
select is(public.ban_member('00000000-0000-4000-8000-0000000000d1', 'spam'), 0, 'a ban');
select is((select status::text || '/' || rejection_reason from public.poem_submissions where title = 'waiting'), 'rejected/account-banned', 'rejects waiting poems');
select throws_ok($$select public.remove_member_poems('00000000-0000-4000-8000-0000000000a1', 'r')$$, 'P0002', null, 'only for banned members');
select is(public.remove_member_poems('00000000-0000-4000-8000-0000000000d1', 'r'), 2, 'their poems can be removed later');
select is(public.unban_member('00000000-0000-4000-8000-0000000000d1', true), 2, 'and restored with the ban lifted');
select public.ban_member('00000000-0000-4000-8000-0000000000b1', 'spam');
select pg_temp.act_as('00000000-0000-4000-8000-0000000000b1');
select throws_ok($$select public.upsert_my_poet_profile('new name')$$, '42501', null, 'a banned member cannot change the public name');

-- The log
select pg_temp.act_as('00000000-0000-4000-8000-0000000000c1');
select is((select actor_role::text from public.list_audit_log() where table_name = 'poems' and subject = 'better title' limit 1), 'moderator', 'the log says who changed which poem');

select * from finish();
rollback;
