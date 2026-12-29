begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(52);

-- a = submitter, b and d = readers, c = moderator.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'a@test.local'),
  ('00000000-0000-4000-8000-0000000000b1', 'b@test.local'),
  ('00000000-0000-4000-8000-0000000000c1', 'm@test.local'),
  ('00000000-0000-4000-8000-0000000000d1', 'd@test.local');
update public.profiles set role = 'moderator' where id = '00000000-0000-4000-8000-0000000000c1';
insert into public.poets (id, name_am, name_en) values ('00000000-0000-4000-8000-0000000000f1', 'ገጣሚ', 'Poet');
insert into public.poems (id, poet_id, title, body, tags, category_id, attribution_status, source, submitted_by, view_count, created_at) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000f1', 'የሙከራ ርዕስ', E'ምስጢራዊ ስንኝ\nሁለተኛ', '{ፍቅር}', (select id from public.categories limit 1), 'disputed', 's', '00000000-0000-4000-8000-0000000000a1', 42, now() - interval '9 days'),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000f1', 'ርዕስ አልባ', 'የመጀመሪያው ስንኝ', null, null, 'community', 's', '00000000-0000-4000-8000-0000000000a1', 1, now()),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-0000000000f1', 'copy', 'copy', null, null, 'community', 's', null, 1, now());
update public.poems set canonical_poem_id = '00000000-0000-4000-8000-000000000001' where id = '00000000-0000-4000-8000-000000000003';
insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source, status, published_poem_id)
  select '00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000f1', 'የሙከራ ርዕስ', 'ምስጢራዊ ስንኝ', id, 's', 'approved', '00000000-0000-4000-8000-000000000001' from public.categories limit 1;
insert into public.favorites (user_id, poem_id, created_at) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000000001', '2026-01-02'),
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-000000000001', '2026-01-03');
insert into public.reports (id, poem_id, reported_by, reason, status, resolved_at, former_attribution_status) values
  ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000b1', 'old', 'resolved', '2026-01-05', null),
  ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000d1', 'open', 'open', null, 'verified');
insert into public.poem_view_daily values ('00000000-0000-4000-8000-000000000001', current_date, 7);
insert into public.poem_share_daily values ('00000000-0000-4000-8000-000000000001', current_date, 2);

create function pg_temp.act_as(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
$$;
-- Everything that must survive a round trip.
create function pg_temp.state() returns jsonb language sql as $$
  select jsonb_build_object(
    'poems', (select jsonb_agg(to_jsonb(p) order by p.id) from public.poems p),
    'favorites', (select jsonb_agg(to_jsonb(f) - 'id' order by f.user_id) from public.favorites f),
    'reports', (select jsonb_agg(to_jsonb(r) order by r.id) from public.reports r),
    'views', (select jsonb_agg(to_jsonb(v)) from public.poem_view_daily v),
    'shares', (select jsonb_agg(to_jsonb(v)) from public.poem_share_daily v),
    'endings', (select jsonb_agg(to_jsonb(e) order by e.poem_id, e.letter) from public.poem_line_endings e),
    'submission', (select published_poem_id from public.poem_submissions where id = '00000000-0000-4000-8000-0000000000e1'));
$$;
create temp table before as select pg_temp.state() as state;

-- Guests and members
set local role anon;
select throws_ok($$select public.my_removed_favorites()$$, '42501', null, 'guests have no notices');
select throws_ok($$select public.remove_poem('00000000-0000-4000-8000-000000000001', 'r')$$, '42501', null, 'guests cannot remove');
reset role;
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-0000000000b1');
select throws_ok($$select public.remove_poem('00000000-0000-4000-8000-000000000001', 'r')$$, '42501', null, 'members cannot remove');
select throws_ok($$select public.restore_poem('00000000-0000-4000-8000-000000000001')$$, '42501', null, 'members cannot restore');
select throws_ok($$select public.erase_removed_poem('00000000-0000-4000-8000-000000000001')$$, '42501', null, 'members cannot erase');
select throws_ok($$select public.ban_member('00000000-0000-4000-8000-0000000000a1', 'r', true)$$, '42501', null, 'members cannot ban');
select throws_ok($$select public.unban_member('00000000-0000-4000-8000-0000000000a1')$$, '42501', null, 'members cannot unban');
select throws_ok($$select * from public.list_removed_poems()$$, '42501', null, 'members cannot list removed poems');
select throws_ok($$select * from public.list_banned_members()$$, '42501', null, 'members cannot list banned members');
select throws_ok($$select * from public.removed_poems$$, '42501', null, 'the table is closed');
select throws_ok($$select * from public.removed_favorites$$, '42501', null, 'the favorites table is closed');

-- Removing
select pg_temp.act_as('00000000-0000-4000-8000-0000000000c1');
select throws_ok($$delete from public.poems where id = '00000000-0000-4000-8000-000000000001'$$, '42501', null, 'staff cannot delete around the function');
select throws_ok($$select public.purge_removed_poems()$$, '42501', null, 'nobody can start the purge');
select throws_ok($$select public.erase_poem_text('00000000-0000-4000-8000-000000000001')$$, '42501', null, 'the inner erase is closed');
select throws_ok($$select public.remove_poem('00000000-0000-4000-8000-000000000001', '  ')$$, '22023', null, 'a reason is required');
select throws_ok($$select public.remove_poem('00000000-0000-4000-8000-0000000000ff', 'r')$$, 'P0002', null, 'an unknown poem is refused');
select lives_ok($$select public.remove_poem('00000000-0000-4000-8000-000000000001', 'copyright')$$, 'a moderator removes a poem');
select is((select count(*)::int from public.poems where id = '00000000-0000-4000-8000-000000000001'), 0, 'it is no longer published');
select is((select row(title, title_hidden, favorites_count, removed_with_ban)::text from public.list_removed_poems()), row('የሙከራ ርዕስ'::text, false, 2::bigint, false)::text, 'moderators see it with its favorites');
select ok((select restorable_until > now() + interval '29 days' from public.list_removed_poems()), 'it can be restored for 30 days');

-- What people see
select pg_temp.act_as('00000000-0000-4000-8000-0000000000b1');
select is((select row(title, poet_name_am, created_at)::text from public.my_removed_favorites()), row('የሙከራ ርዕስ'::text, 'ገጣሚ'::text, '2026-01-02'::timestamptz)::text, 'the reader gets a notice');
select is((select count(*)::int from public.my_removed_submissions()), 0, 'but not the reason');
select ok(public.export_my_data() -> 'removed_favorites' -> 0 ->> 'title' = 'የሙከራ ርዕስ', 'the notice is in the export');
select pg_temp.act_as('00000000-0000-4000-8000-0000000000a1');
select is((select reason from public.my_removed_submissions()), 'copyright', 'the submitter gets the reason');
select is((select count(*)::int from public.my_removed_favorites()), 0, 'nobody sees the notices of others');
select lives_ok($$select public.clear_removed_favorite('00000000-0000-4000-8000-000000000001')$$, 'clearing what is not yours does nothing');

-- Restoring gives everything back
select pg_temp.act_as('00000000-0000-4000-8000-0000000000c1');
select lives_ok($$select public.restore_poem('00000000-0000-4000-8000-000000000001')$$, 'a moderator restores it');
reset role;
select is(pg_temp.state(), (select state from before), 'poem, favorites, reports, reads, and links are as before');
select is((select count(*)::int from public.removed_poems) + (select count(*)::int from public.removed_favorites), 0, 'nothing is left behind');
-- Search leaves disputed poems out.
update public.poems set attribution_status = 'community' where id = '00000000-0000-4000-8000-000000000001';
select is((select count(*)::int from public.search_poems('ምስጢራዊ ስንኝ', 5, 0) where id = '00000000-0000-4000-8000-000000000001'), 1, 'search finds it again');
set local role authenticated;
select throws_ok($$select public.restore_poem('00000000-0000-4000-8000-000000000001')$$, 'P0002', null, 'it cannot be restored twice');

-- Titles that must not be shown
select public.remove_poem('00000000-0000-4000-8000-000000000001', 'abuse', true);
select public.remove_poem('00000000-0000-4000-8000-000000000002', 'r');
select is((select string_agg(title_hidden::text, ',') from public.list_removed_poems()), 'true,true', 'hidden and missing titles are marked');
select pg_temp.act_as('00000000-0000-4000-8000-0000000000b1');
select is((select title from public.my_removed_favorites()), null, 'readers do not get a hidden title');
select lives_ok($$select public.clear_removed_favorite('00000000-0000-4000-8000-000000000001')$$, 'a reader clears a notice');
select is((select count(*)::int from public.my_removed_favorites()), 0, 'and it is gone');

-- Thirty days later
reset role;
select is((select count(*)::int from public.removed_favorites), 1, 'the notice of the other reader stays');
select is(public.purge_removed_poems(), 0, 'nothing is erased early');
update public.removed_poems set removed_at = now() - interval '31 days' where id = '00000000-0000-4000-8000-000000000001';
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-0000000000c1');
select throws_ok($$select public.restore_poem('00000000-0000-4000-8000-000000000001')$$, '22023', null, 'too late to restore');
reset role;
select is(public.purge_removed_poems(), 1, 'the text is erased');
select is((select count(*)::int from public.removed_poems where snapshot::text like '%ምስጢራዊ%'), 0, 'from the removed poems');
select is((select count(*)::int from public.audit_log where row_id in ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000e1') and (concat(old_row, new_row) like '%ምስጢራዊ%')), 0, 'and from the audit log');
select is((select count(*)::int from cron.job where jobname = 'purge-removed-poems' and active), 1, 'the nightly job is scheduled');
set local role authenticated;
select lives_ok($$select public.erase_removed_poem('00000000-0000-4000-8000-000000000002')$$, 'a moderator can erase at once');
select throws_ok($$select public.restore_poem('00000000-0000-4000-8000-000000000002')$$, '22023', null, 'which is final');

-- Bans
reset role;
insert into public.poems (id, poet_id, title, body, attribution_status, source, submitted_by) values
  ('00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-0000000000f1', 'four', 'x', 'community', 's', '00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
select throws_ok($$select public.ban_member('00000000-0000-4000-8000-0000000000c1', 'r', true)$$, '42501', null, 'staff cannot be banned');
select is(public.ban_member('00000000-0000-4000-8000-0000000000a1', 'spam'), 0, 'a ban keeps the poems');
select is((select row(reason, poems_count, restorable_count)::text from public.list_banned_members()), row('spam'::text, 1::bigint, 0::bigint)::text, 'and lists the member');
select is(public.ban_member('00000000-0000-4000-8000-0000000000a1', 'theft', true), 1, 'unless the moderator removes them');
select is((select restorable_count from public.list_banned_members()), 1::bigint, 'they can come back');
select is(public.unban_member('00000000-0000-4000-8000-0000000000a1', true), 1, 'with the end of the ban');
select is((select count(*)::int from public.poems where id = '00000000-0000-4000-8000-000000000004'), 1, 'the poem is published again');

-- A deleted account leaves nothing
reset role;
delete from auth.users where id = '00000000-0000-4000-8000-0000000000d1';
select is((select count(*)::int from public.removed_favorites), 0, 'notices go with the account');

select * from finish();
rollback;
