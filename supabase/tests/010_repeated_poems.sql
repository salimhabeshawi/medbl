begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(51);

-- a = member, c = moderator.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'a@test.local'),
  ('00000000-0000-4000-8000-0000000000c1', 'm@test.local');
update public.profiles set role = 'moderator' where id = '00000000-0000-4000-8000-0000000000c1';
insert into public.poets (id, name_am) values ('00000000-0000-4000-8000-0000000000f1', 'ገጣሚ');

create function pg_temp.act_as(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
$$;
create function pg_temp.pid(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid $$;
create function pg_temp.sid(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-a000-' || lpad(n::text, 12, '0'))::uuid $$;
create function pg_temp.publish(n int, p_body text) returns void language sql as $$
  insert into public.poems (id, poet_id, title, body, attribution_status, source, view_count)
  values (pg_temp.pid(n), '00000000-0000-4000-8000-0000000000f1', 'poem ' || n, p_body, 'community', 's', 9);
$$;
create function pg_temp.send(n int, p_body text) returns void language sql as $$
  insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source)
  select pg_temp.sid(n), '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000f1', 'sent ' || n, p_body, id, 's' from public.categories limit 1;
$$;
create function pg_temp.verdict(n int) returns text language sql as $$
  select string_agg(source || ':' || kind || ':' || percent, ',') from public.find_repeats(pg_temp.sid(n));
$$;

-- Poem 1 has eight lines of four words, 32 words in all.
select pg_temp.publish(1, E'ኃይለኛ ነፋስ በሠማይ ላይ\nየዓለም ብርሃን በልቤ ውስጥ\nሕልሜን ጻፍኩት በማለዳ ተነስቼ\nእንግዳ ሆኜ በራሴው ጓዳ\nወንዙም ሲፈስ ድምፁ ያምራል\nተራራው ጫፍ ላይ ጉም አለ\nእናቴ ቡና ታፈላ ነበር\nልጅነቴ እንደ ህልም አለፈ');
select pg_temp.publish(2, E'ከተማው ሁሉ ዝም ብሏል ዛሬ\nመንገዱ ባዶ ሰው የለበትም\nአንድ ውሻ ብቻ ይጮሃል ሩቅ\nኃይለኛ ነፋስ በሠማይ ሲነፍስ\nመስኮቴን ዘግቼ እጽፋለሁ ለብቻዬ');

select pg_temp.send(1, E'ሀይለኛ ነፋስ፣ በሰማይ ላይ!\nየአለም ብርሀን በልቤ ውስጥ\nህልሜን ጻፍኩት በማለዳ ተነስቼ\nእንግዳ ሆኜ በራሴው ጓዳ\nወንዙም ሲፈስ ድምጹ ያምራል\nተራራው ጫፍ ላይ ጉም አለ\nእናቴ ቡና ታፈላ ነበር\nልጅነቴ እንደ ሕልም አለፈ');
select pg_temp.send(2, E'ኃይለኛ ነፋስ\nበሠማይ ላይ የዓለም ብርሃን\nበልቤ ውስጥ ሕልሜን ጻፍኩት በማለዳ\nተነስቼ እንግዳ ሆኜ በራሴው ጓዳ');
select pg_temp.send(3, E'ወንዙም ሲፈስ ድምፁ ያምራል\nተራራው ጫፍ ላይ ጉም አለ');
select pg_temp.send(4, (select body from public.poems where id = pg_temp.pid(1)) || E'\nአሁን ግን ሁሉም ነገር ተቀይሯል\nቤቱ ፈርሷል ዛፉም ተቆርጧል\nትዝታዬ ብቻ ቀርቷል ከእኔ ጋር\nእሱም አንድ ቀን ይጠፋ ይሆናል\nስለዚህ ጻፍኩት ይህን ሁሉ ዛሬ');
select pg_temp.send(5, E'ባሕሩ ሰፊ ነው ዳርቻ የለውም\nመርከቤም ትንሽ ናት ሸራዋ ነጭ\nኮከብ እያየሁ እጓዛለሁ ሌሊት\nኃይለኛ ነፋስ በሠማይ ሲመጣ\nእጸልያለሁ እስኪነጋ ድረስ');

select pg_temp.send(6, E'ኃይለኛ ነፋሱ በሠማይ ላይ\nየዓለም ብርሃናት በልቤ ውስጥ\nሕልሜን ጻፍሁት በማለዳ ተነስቼ\nእንግዳ ሆኘ በራሴው ጓዳ\nወንዙም ሲፈስስ ድምፁ ያምራል\nተራራው ጫፉ ላይ ጉም አለ\nእናቴ ቡናን ታፈላ ነበር\nልጅነቴ እንደህ ህልም አለፈ');
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-0000000000c1');
select alike(pg_temp.verdict(1), 'poem:same:100%', 'the same poem in another spelling');
select alike(pg_temp.verdict(2), 'poem:part:100%', 'the first half with other line breaks');
select alike(pg_temp.verdict(3), 'poem:part:100%', 'two lines from the middle');
select alike(pg_temp.verdict(4), 'poem:longer:100%', 'a longer version');
select is(pg_temp.verdict(5), null, 'a shared phrase is not a repeat');
select ok(pg_temp.verdict(6) ~ '^poem:similar:[5-9]', 'a poem with a mistake in most lines');
select ok(pg_temp.verdict(1) like '%submission:%', 'waiting submissions are compared with each other');
select is((select array_agg(right(id::text, 1) order by id) from public.repeats_in_queue()), array['1','2','3','4'], 'the queue knows its repeats');
select is((select row(waiting, published)::text from public.count_repeats()), row(4::bigint, 0::bigint)::text, 'and counts them');

-- Comparing
select is((select count(*)::int from public.compare_with(E'እናቴ ቡና ታፈላ ነበር\nይህ አዲስ መስመር ነው', 'poem', pg_temp.pid(1)) where side = 'new' and shared), 1, 'shared lines are marked in the new text');
select is((select string_agg(line_number::text, ',') from public.compare_with(E'እናቴ ቡና ታፈላ ነበር\nይህ አዲስ መስመር ነው', 'poem', pg_temp.pid(1)) where side = 'old' and shared), '7', 'and in the old one');
select throws_ok($$select * from public.compare_with('x', 'poem', gen_random_uuid())$$, 'P0002', null, 'an unknown text cannot be compared');

-- What members may do
select pg_temp.act_as('00000000-0000-4000-8000-0000000000a1');
select is((select poem_number || kind from public.check_repeats(E'ወንዙም ሲፈስ ድምፁ ያምራል ተራራው ጫፍ ላይ ጉም አለ')), (select poem_number || 'part' from public.poems where id = pg_temp.pid(1)), 'a member learns of a published poem');
select is((select count(*)::int from public.check_repeats(E'ባሕሩ ሰፊ ነው ዳርቻ የለውም መርከቤም ትንሽ ናት ሸራዋ ነጭ')), 0, 'but not of a waiting one');
select is((select count(*)::int from public.check_repeats('')), 0, 'an empty text matches nothing');
select throws_ok($$select * from public.find_repeats(pg_temp.sid(1))$$, '42501', null, 'members cannot search the queue');
select throws_ok($$select * from public.repeats_in_queue()$$, '42501', null, 'members cannot list repeats');
select throws_ok($$select * from public.compare_with('x', 'submission', pg_temp.sid(1))$$, '42501', null, 'members cannot read other texts');
select throws_ok($$select public.reject_as_repeat(pg_temp.sid(1), pg_temp.pid(1))$$, '42501', null, 'members cannot reject');
select throws_ok($$select public.complete_poem(pg_temp.sid(4), pg_temp.pid(1), 'x')$$, '42501', null, 'members cannot complete');
select throws_ok($$select public.dismiss_repeats(pg_temp.pid(1), array[pg_temp.pid(2)])$$, '42501', null, 'members cannot dismiss');
select throws_ok($$select * from public.list_repeat_pairs()$$, '42501', null, 'members cannot list pairs');
select is((select count(*)::int from public.count_repeats()), 0, 'members get no counts');
select throws_ok($$select * from public.poem_fingerprints$$, '42501', null, 'fingerprints are closed');
select throws_ok($$select * from public.repeat_pairs$$, '42501', null, 'pairs are closed');
select throws_ok($$update public.poem_submissions set repeat_of_poem_id = pg_temp.pid(1) where id = pg_temp.sid(5)$$, '42501', null, 'members cannot link a submission');
reset role;
set local role anon;
select pg_temp.act_as(null);
select throws_ok($$select * from public.check_repeats('x')$$, '42501', null, 'guests cannot check');

-- Reject as a repeat
reset role;
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-0000000000c1');
select lives_ok($$select public.reject_as_repeat(pg_temp.sid(1), pg_temp.pid(1))$$, 'a moderator rejects a repeat');
select is((select status || '/' || rejection_reason || '/' || (repeat_of_poem_id = pg_temp.pid(1)) from public.poem_submissions where id = pg_temp.sid(1)), 'rejected/repeat/true', 'with the reason and the poem');
select throws_ok($$select public.reject_as_repeat(pg_temp.sid(1), pg_temp.pid(1))$$, 'P0002', null, 'only once');

-- Complete a poem
reset role;
insert into public.favorites (user_id, poem_id) values ('00000000-0000-4000-8000-0000000000a1', pg_temp.pid(1));
create temp table before as select poem_number, slug, view_count from public.poems where id = pg_temp.pid(1);
set local role authenticated;
select lives_ok($$select public.complete_poem(pg_temp.sid(4), pg_temp.pid(1), (select body from public.poem_submissions where id = pg_temp.sid(4)))$$, 'a longer text completes the poem');
select is((select body from public.poems where id = pg_temp.pid(1)), (select body from public.poem_submissions where id = pg_temp.sid(4)), 'the poem has the new text');
reset role;
select is((select row(p.poem_number, p.slug, p.view_count)::text from public.poems p where id = pg_temp.pid(1)), (select row(b.*)::text from before b), 'number, address, and reads stay');
select is((select count(*)::int from public.favorites where poem_id = pg_temp.pid(1)), 1, 'likes stay');
select is((select status::text from public.poem_submissions where id = pg_temp.sid(4)), 'approved', 'the submission is approved');
update public.poems set attribution_status = 'disputed' where id = pg_temp.pid(2);
set local role authenticated;
select throws_ok($$select public.complete_poem(pg_temp.sid(5), pg_temp.pid(2), 'x')$$, '22023', null, 'a disputed poem is not changed');

-- Removed poems are recognised, until someone erases them
select public.remove_poem(pg_temp.pid(1), 'copyright');
select alike(pg_temp.verdict(3), 'removed:part:100%', 'a removed poem is recognised');
select is((select reason from public.find_repeats(pg_temp.sid(3)) limit 1), 'copyright', 'with the reason');
reset role;
select is((select repeat_of_poem_id from public.poem_submissions where id = pg_temp.sid(1)), null, 'the link goes with the poem');
set local role authenticated;
select public.restore_poem(pg_temp.pid(1));
reset role;
select is((select repeat_of_poem_id from public.poem_submissions where id = pg_temp.sid(1)), pg_temp.pid(1), 'and returns with it');
set local role authenticated;
select public.remove_poem(pg_temp.pid(1), 'copyright');
reset role;
update public.removed_poems set removed_at = now() - interval '31 days';
select public.purge_removed_poems();
set local role authenticated;
select alike(pg_temp.verdict(3), 'removed:part:100%', 'also after its text has expired');
select throws_ok($$select * from public.compare_with('x', 'removed', pg_temp.pid(1))$$, 'P0002', null, 'then there is nothing to compare');
select public.erase_removed_poem(pg_temp.pid(1));
select ok(coalesce(pg_temp.verdict(3), '') not like '%removed%', 'Erase now forgets it');

-- Published pairs
reset role;
select pg_temp.publish(11, E'አንድ ሁለት ሦስት አራት\nአምስት ስድስት ሰባት ስምንት\nዘጠኝ አስር አስራ አንድ\nአስራ ሁለት አስራ ሦስት');
select pg_temp.publish(12, E'አምስት ስድስት ሰባት ስምንት\nዘጠኝ አስር አስራ አንድ');
set local role authenticated;
select is((select (older ->> 'title') || '|' || (newer ->> 'title') || '|' || kind || '|' || percent from public.list_repeat_pairs()), 'poem 11|poem 12|part|100', 'published repeats are listed');
select public.dismiss_repeats(pg_temp.pid(12), array[pg_temp.pid(11)]);
select is((select count(*)::int from public.list_repeat_pairs()), 0, 'different poems are dismissed');
reset role;
update public.poems set body = body || E'\nተጨማሪ' where id = pg_temp.pid(12);
set local role authenticated;
select is((select count(*)::int from public.list_repeat_pairs()), 0, 'and stay dismissed after a correction');
reset role;
select pg_temp.publish(13, E'አምስት ስድስት ሰባት ስምንት\nዘጠኝ አስር አስራ አንድ');
set local role authenticated;
select is((select count(*)::int from public.list_repeat_pairs()), 2, 'a new copy is a new pair');
select public.mark_poem_duplicate(pg_temp.pid(13), pg_temp.pid(11));
select public.mark_poem_duplicate(pg_temp.pid(12), pg_temp.pid(11));
select is((select count(*)::int from public.list_repeat_pairs()), 0, 'marked copies are settled');
reset role;
delete from public.poem_submissions;
select is((select count(*)::int from public.poem_fingerprints where source = 'submission'), 0, 'fingerprints go with the submission');
delete from public.poems;
select is((select count(*)::int from public.poem_fingerprints where source = 'poem') + (select count(*)::int from public.repeat_pairs), 0, 'and with the poem');

insert into public.poem_fingerprints (source, source_id, groups)
select 'poem', gen_random_uuid(), public.word_groups(E'አንድ ሁለት ሦስት አራት\nአምስት ስድስት ሰባት ስምንት');
select lives_ok($q$select pg_temp.publish(14, E'አንድ ሁለት ሦስት አራት\nአምስት ስድስት ሰባት ስምንት')$q$, 'a leftover fingerprint does not stop a poem');

select * from finish();
rollback;
