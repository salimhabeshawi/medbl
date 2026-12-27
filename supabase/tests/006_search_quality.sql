begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();

-- Helpers ---------------------------------------------------------------------
select is(amharic_skeleton('ሰላም'), amharic_skeleton('ሰለም'), 'a skeleton ignores the vowel');
select isnt(amharic_skeleton('ሰላም'), amharic_skeleton('ከላም'), 'but not the consonant');
select is(amharic_skeleton('ቋንቋ'), amharic_skeleton('ቃንቃ'), 'labialized letters join their series');
select is(amharic_skeleton('abc 12'), 'abc 12', 'other scripts are left alone');
select is(name_query_words('የጸጋዬ ግጥሞች'), array['የጸጋዬ'], 'the word for poems is not part of a name');
select is((select distance from near_names(array['bebe'], array['00000000-0000-4000-8000-000000000001'::uuid], array['አበበ abebe'])), 1, 'one missing letter');
select is((select count(*)::int from near_names(array['xyzw'], array['00000000-0000-4000-8000-000000000001'::uuid], array['አበበ abebe'])), 0, 'another name is not near');
select is((select count(*)::int from near_names('{}', '{}', '{}')), 0, 'nothing in, nothing out');

-- Fixtures --------------------------------------------------------------------
insert into categories (id, name_am, name_en) values
  ('00000000-0000-4000-8000-0000000000c1', 'ሙከራመደብ', 'Zzcat'),
  ('00000000-0000-4000-8000-0000000000c2', 'ሌላመደብ', 'Yycat');
insert into poets (id, name_am, name_en) values
  ('00000000-0000-4000-8000-0000000000b1', 'ቀጸላዬ ዘመነድኅን', 'Qetselaye Zemenedhin'),
  ('00000000-0000-4000-8000-0000000000b2', 'ዝናሽወርቅ ገመቹ', 'Zinashwork Gemechu'),
  ('00000000-0000-4000-8000-0000000000b3', 'ባዶመዝገብ ያልታተመው', 'Zzempty Poet');
insert into poems (id, poet_id, title, body, category_id, tags, source) values
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000b1', 'ዥጉርጉሩ ቀስተደመና',
   E'ቀስተደመናው ወጣ ከዝናቡ ኋላ\nሰባት ቀለም ለብሶ እንደ ሙሽራ ጥላ\nዥጉርጉሩ ሰማይ ፈገግ አለ ዛሬ', '00000000-0000-4000-8000-0000000000c1', array['ዥምባጩ'], 't'),
  ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000b2', 'የቆቅ ጩኸት',
   E'ቆቋ ጮኸች ከጫካው ዳር\nዥጉርጉሩ ቀስተደመና ሲታይ በሰማይ ጫፍ', '00000000-0000-4000-8000-0000000000c2', null, 't');

create function pg_temp.first_hit(q text) returns text language sql as $$
  select right(id::text, 2) || ' ' || match_type from public.search_poems(q) limit 1;
$$;
create function pg_temp.poet(q text) returns text language sql as $$
  select right(id::text, 2) from public.search_poets(q) limit 1;
$$;
set local role anon;

-- Order -----------------------------------------------------------------------
select is(pg_temp.first_hit('ዥጉርጉሩ ቀስተደመና'), 'd1 title', 'a title comes before a poem that only contains the words');
select is(pg_temp.first_hit('ዥጉርጉሩ ቀስተ'), 'd1 title', 'a title is found while it is being typed');
select is(pg_temp.first_hit('ዥጉ'), 'd1 title', 'two letters match the start of a title');
select is(pg_temp.first_hit('ቀጸላዬ ዘመነድኅን'), 'd1 poet', 'a poet''s full name finds their poems');
select is(pg_temp.first_hit('ዥምባጩ'), 'd1 words', 'a tag finds its poem');

-- Mistakes --------------------------------------------------------------------
select is(pg_temp.first_hit('ዥጉርጋሩ ቀስተደመና'), 'd1 similar', 'a title with a wrong vowel');
select is(pg_temp.first_hit('ዥጉርጉሩ ቀስተመና'), 'd1 similar', 'a title with a missing letter');
select is(pg_temp.first_hit('ሰባት ቀለም ለብሶ እንደ ንጉሥ ጥላ'), 'd1 similar', 'a line with one wrong word');
select is(pg_temp.first_hit('ጥላ ሙሽራ እንደ ለብሶ ቀለም ሰባት'), 'd1 words', 'a line in another order');
select is((select l ->> 't' from search_poems('ሰባት ቀለም ለብሶ እንደ ንጉሥ ጥላ') s, jsonb_array_elements(s.snippet) l
  where s.id = '00000000-0000-4000-8000-0000000000d1' and (l ->> 'h')::boolean), 'ሰባት ቀለም ለብሶ እንደ ሙሽራ ጥላ', 'only the closest line is marked');
select is((select count(*)::int from search_poems('ፐፐፐፐ ጰጰጰጰ ፏፏፏፏ')), 0, 'nonsense finds nothing');

-- Poets -----------------------------------------------------------------------
select is(pg_temp.poet('ቀጸላዬ'), 'b1', 'one of the names');
select is(pg_temp.poet('ቀፀላዬ ዘመነድህን'), 'b1', 'another spelling');
select is(pg_temp.poet('ዘመነድኅን ቀጸላዬ'), 'b1', 'the names in the other order');
select is(pg_temp.poet('ቀጸሌዬ ዘመነድኅን'), 'b1', 'a wrong vowel');
select is(pg_temp.poet('qetslaye'), 'b1', 'a missing Latin letter');
select is(pg_temp.poet('ZINASH'), 'b2', 'the beginning of a Latin name');
select is(pg_temp.poet('ባዶመዝገብ'), 'b3', 'poets without poems can be chosen for a submission');
select is((select count(*)::int from search_directory('ባዶመዝገብ') where kind = 'poet'), 0, 'but the site does not list them in search');
select is((select count(*)::int from list_public_poets(p_query => 'ዘመነድህን ቀጸላዬ')), 1, 'the poets page finds the same poets');
select is((select name_en from search_directory('zzcet') where kind = 'category' limit 1), 'Zzcat', 'a misspelled category');

-- Categories and pages --------------------------------------------------------
select is((select string_agg(right(id::text, 2), ',') from search_poems('ዥጉርጉሩ', p_category_id => '00000000-0000-4000-8000-0000000000c2')), 'd2', 'only the chosen category');
select is((select total_count::int from search_poems('ዥጉርጉሩ', 1, 0)), 2, 'the total counts every page');
select is((select count(distinct id)::int from (select id from search_poems('ዥጉርጉሩ', 1, 0) union all select id from search_poems('ዥጉርጉሩ', 1, 1)) x), 2, 'pages do not repeat a poem');
select is((select count(*)::int from search_poems('ዥጉርጉሩ', 20, 20)), 0, 'nothing after the last page');
select ok((select max(char_length(body)) <= 400 from search_poems('ዥጉርጉሩ')), 'results carry the opening, not the whole poem');

-- Hostile input
select lives_ok($$select * from search_poems(E'a:* & !b | (c) <-> ''d'' \\')$$, 'text search operators are only text');
select lives_ok($$select * from search_poets(repeat('ሀ ለ ሐ መ ', 200), 1000000)$$, 'long names are safe');
select is((select count(*)::int from search_poets('%')) + (select count(*)::int from search_poets(null)), 0, 'no wildcard, no null');
reset role;

-- A queue of recent changes makes every search slow until it is emptied.
select is((select string_agg(c.relname, ', ') from pg_class c join pg_am a on a.oid = c.relam and a.amname = 'gin'
  where c.relname ~ '^(poems_search_|poems_title_skeleton_|poets_search_)' and not coalesce('fastupdate=off' = any (c.reloptions), false)),
  null, 'search indexes are written at once');
select is((select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname = 'search_poems'), 1, 'search_poems has no second version');

select * from finish();
rollback;
