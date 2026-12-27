begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();

create function pg_temp.act_as(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
$$;

-- normalize_amharic -----------------------------------------------------------
select is(normalize_amharic('ሐ ሑ ሒ ሔ ሕ ሖ'), normalize_amharic('ሀ ሁ ሂ ሄ ህ ሆ'), 'ሐ series folds to ሀ');
select is(normalize_amharic('ኀ ኁ ኂ ኄ ኅ ኆ'), normalize_amharic('ሀ ሁ ሂ ሄ ህ ሆ'), 'ኀ series folds to ሀ');
select is(normalize_amharic('ሃ ሓ ኃ'), 'ሀ ሀ ሀ', '4th-order h letters fold to ሀ');
select is(normalize_amharic('ሠ ሡ ሢ ሣ ሤ ሥ ሦ'), 'ሰ ሱ ሲ ሳ ሴ ስ ሶ', 'ሠ series folds to ሰ');
select is(normalize_amharic('ዐ ዑ ዒ ዓ ዔ ዕ ዖ'), 'አ ኡ ኢ አ ኤ እ ኦ', 'ዐ series folds to አ, ዓ to አ');
select is(normalize_amharic('ኣ'), 'አ', 'ኣ folds to አ');
select is(normalize_amharic('ፀ ፁ ፂ ፃ ፄ ፅ ፆ'), 'ጸ ጹ ጺ ጻ ጼ ጽ ጾ', 'ፀ series folds to ጸ');
select isnt(normalize_amharic('ጠ'), normalize_amharic('ተ'), 'letters with different sounds stay apart');
select is(normalize_amharic('ሰላም፡ለዓለም።'), 'ሰላም ለአለም', 'Ethiopic word space and full stop');
select is(normalize_amharic(E'  ሀገሬ፣\n\t«ውዴ»!  '), 'ሀገሬ ውዴ', 'punctuation, quotes, and whitespace collapse');
select is(normalize_amharic('ሥነ ጽሑፍ'), normalize_amharic('ስነ-ጽሑፍ'), 'compound: space = hyphen');
select is(normalize_amharic('ሥነ ጽሑፍ'), normalize_amharic('ስነጽሁፍ'), 'compound: space = joined');
select is(normalize_amharic('የሥነ ጽሑፍ'), normalize_amharic('የስነጽሁፍ'), 'compound with a prefix');
select is(normalize_amharic(E'ሰ\u200Bላ\uFEFFም'), 'ሰላም', 'zero-width characters vanish');
select is(normalize_amharic(E'ገ\u135Fና'), 'ገና', 'Ethiopic combining marks vanish');
select is(normalize_amharic('Tsegaye GEBRE-Medhin'), 'tsegaye gebre medhin', 'Latin is lower-cased');
select is(normalize_amharic(null), '', 'null gives an empty text');
select is((select count(*)::int from (values ('ሥነ ሥነ ጽሑፍ'), ('የሥነ-ሥነ ግጥም ሥነ'), (E'ሐገር፡ ኃይል -- \u135F ዓለም'), ('ስለ ስነ ጽሁፍ'), ('O''Neil’s Émile')) t(x)
  where normalize_amharic(normalize_amharic(x)) <> normalize_amharic(x)), 0, 'normalizing twice changes nothing');
select is((select count(*)::int from generate_series(x'1200'::int, x'137C'::int) c
  where normalize_amharic(normalize_amharic(chr(c))) <> normalize_amharic(chr(c))), 0, 'idempotent for every Ethiopic letter');
select is(first_fidel('ኃይሌ'), 'ሀ', 'ኃ is filed under ሀ');
select is(first_fidel('ዓለም'), 'አ', 'ዓ is filed under አ');
select is(first_fidel('ሚስጥር'), 'መ', 'any order is filed under the first order');
select is(first_fidel('ቋንቋ'), 'ቀ', 'labialized letters join their series');
select is(first_fidel('Hello'), '#', 'other scripts share one entry');

-- Slugs -----------------------------------------------------------------------
select is(url_slug('  የእናት ፍቅር፣ (ክፍል 2)! '), 'የእናት-ፍቅር-ክፍል-2', 'Amharic slug keeps the original spelling');
select is(url_slug('Love & ፍቅር / Café'), 'love-ፍቅር-cafe', 'mixed scripts');
select is(url_slug('?!።'), '', 'no letters gives nothing');
select is(poem_slug('።።', '።', 7, 'Folk poetry'), '7-folk-poetry', 'fallback to number and poet');
select is(poem_slug(repeat('ረጅም ', 40), 'x', 9, 'Abebe Kebede'), '9-abebe-kebede', 'long titles use the Latin form');
select ok(char_length(poem_slug(repeat('ረጅም ', 40), 'x', 9, null)) <= 80, 'never longer than 80');
select is(poem_slug('ርዕስ አልባ', E'\n ሰማይ ላይ ያለች\nሁለት', 3, null), 'ሰማይ-ላይ-ያለች', 'untitled poems use the first line');

-- Fixtures --------------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'seo-mod@test.local'),
  ('00000000-0000-4000-8000-0000000000a2', 'seo-member@test.local');
update profiles set role = 'moderator' where id = '00000000-0000-4000-8000-0000000000a1';
insert into categories (id, name_am, name_en) values ('00000000-0000-4000-8000-0000000000c1', 'ሙከራመደብ', 'Zzcat');
insert into poets (id, name_am, name_en) values
  ('00000000-0000-4000-8000-0000000000b1', 'ጸጋዬ ሙከራዊ', 'Tsegaye Zztest'),
  ('00000000-0000-4000-8000-0000000000b2', 'ሌላ ሙከራዊ', 'Tsegaye Zztest');
insert into poems (id, poet_id, title, body, category_id, source) values
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000b1', 'የማለዳ ጸሐይ',
   E'ኃይለኛ ነፋስ በሠማይ ላይ ነፈሰ፣\nየዓለም ብርሃን በልቤ ውስጥ ፈሰሰ።\n\nሕልሜን በሥነ ጽሑፍ ጻፍኩት በማለዳ፤\nእንግዳ ሆኜ በራሴው ጓዳ።', '00000000-0000-4000-8000-0000000000c1', 't'),
  ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000b2', 'ሌላ ግጥም',
   E'ነፋስ ነፈሰ በማለዳ ላይ\nብርሃን ፈሰሰ ከሰማይ', '00000000-0000-4000-8000-0000000000c1', 't'),
  ('00000000-0000-4000-8000-0000000000d3', '00000000-0000-4000-8000-0000000000b2', 'አጠያያቂው',
   E'ይህ ግጥም አጠያያቂ ነው ተብሏል zzdisputed', '00000000-0000-4000-8000-0000000000c1', 't');
update poems set attribution_status = 'disputed' where id = '00000000-0000-4000-8000-0000000000d3';
insert into poem_submissions (submitted_by, poet_id, title, body, category_id, source, status) values
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000b1', 'zzpendingtitle', 'zzpendingbody line', '00000000-0000-4000-8000-0000000000c1', 't', 'pending'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000b1', 'zzrejectedtitle', 'zzrejectedbody line', '00000000-0000-4000-8000-0000000000c1', 't', 'rejected');

create function pg_temp.first_hit(q text) returns text language sql as $$
  select right(id::text, 2) from public.search_poems(q) limit 1;
$$;

set local role anon;
select pg_temp.act_as(null);

-- Exact-line search -----------------------------------------------------------
select is(pg_temp.first_hit('የማለዳ ጸሐይ'), 'd1', 'exact title');
select is(pg_temp.first_hit('የማለዳ ፀሀይ'), 'd1', 'title in another spelling');
select is(pg_temp.first_hit('ኃይለኛ ነፋስ በሠማይ ላይ ነፈሰ፣'), 'd1', 'exact line');
select is(pg_temp.first_hit('ሀይለኛ ነፋስ በሰማይ ላይ ነፈሰ'), 'd1', 'line in another spelling, no punctuation');
select is(pg_temp.first_hit('በሰማይ ላይ'), 'd1', 'part of a line');
select is(pg_temp.first_hit(E'ሀይለኛ ነፋስ በሰማይ ላይ ነፈሰ\nየአለም ብርሀን በልቤ ውስጥ ፈሰሰ'), 'd1', 'two lines');
select is(pg_temp.first_hit('ኃይለኛ ነፋስ በሠማይ ላይ ነፈሰ የዓለም ብርሃን በልቤ ውስጥ ፈሰሰ'), 'd1', 'two lines pasted as one');
select is(pg_temp.first_hit(E'ሃይለኛ ነፋስ፡በሰማይ፡ላይ፡ነፈሰ!\n\n\nየአለም ብርሃን በልቤ ውስጥ ፈሰሰ...\nህልሜን በስነ-ጽሁፍ ፃፍኩት በማለዳ\nእንግዳ ሆኜ በራሴው ጓዳ'), 'd1', 'whole poem, other punctuation and spelling');
select is(pg_temp.first_hit(E'የማለዳ ጸሐይ\n\nኃይለኛ ነፋስ በሠማይ ላይ ነፈሰ፣\nየዓለም ብርሃን በልቤ ውስጥ ፈሰሰ።\n\nበ ጸጋዬ ሙከራዊ\n\nhttps://medbl.et/poems/1'), 'd1', 'text copied with the share button');
select is(pg_temp.first_hit('ኃይለኛ ንፋስ በሰማይ ላይ ነፈሰ'), 'd1', 'a small mistake still finds it');
select is(pg_temp.first_hit('ህልሜን በስነጽሁፍ'), 'd1', 'compound word joined');
select is(pg_temp.first_hit('ጸጋዬ ሙከራዊ ግጥሞች'), 'd1', '"<poet> ግጥሞች" finds the poet''s poem');
select ok((select bool_or((l ->> 'h')::boolean and l ->> 't' = 'የዓለም ብርሃን በልቤ ውስጥ ፈሰሰ።')
  from search_poems('የአለም ብርሀን በልቤ') s, jsonb_array_elements(s.snippet) l where s.id = '00000000-0000-4000-8000-0000000000d1'),
  'the snippet marks the matched line and keeps the poet''s own spelling');
select is((select count(*)::int from jsonb_array_elements((select snippet from search_poems(E'ነፈሰ\nየአለም ብርሃን') limit 1)) l where (l ->> 'h')::boolean),
  2, 'a match across a line break marks both lines');

-- Nothing unpublished, nothing disputed
select is((select count(*)::int from search_poems('zzpendingbody')) + (select count(*)::int from search_poems('zzpendingtitle')), 0, 'pending submissions never appear');
select is((select count(*)::int from search_poems('zzrejectedbody')) + (select count(*)::int from search_poems('zzrejectedtitle')), 0, 'rejected submissions never appear');
select is((select count(*)::int from search_poems('zzdisputed')), 0, 'disputed poems are left out of search');
select is((select count(*)::int from list_public_poems(p_query => 'zzpendingbody')), 0, 'listings hold published poems only');
select is((select count(*)::int from list_public_poems(p_query => 'zzdisputed')), 1, 'listings keep disputed poems');

-- Hostile input
select is((select count(*)::int from search_poems('%%%')), 0, 'percent is not a wildcard');
select is((select count(*)::int from search_poems('__________')), 0, 'underscore is not a wildcard');
select lives_ok($$select * from search_poems(E'\\ '' " ; -- %_ \\% $1 ) (')$$, 'quotes and backslashes are safe');
select lives_ok($$select * from search_poems(repeat('ሀገር ፍቅር ', 500), 1000000, 1000000)$$, '5,000 characters and huge limits are safe');
select is((select count(*)::int from search_poems('a')) + (select count(*)::int from search_poems('')) + (select count(*)::int from search_poems(null)), 0, 'under two characters finds nothing');
select is((select count(*)::int from search_directory('ጸጋዬ') where kind = 'poet'), 1, 'directory lists poets with poems');
select is((select kind from search_directory('zzcat') limit 1), 'category', 'directory lists categories');

-- Who may do what
select ok(not has_function_privilege('anon', 'public.find_similar_poems(text,integer)', 'EXECUTE'), 'anon cannot run the duplicate check');
select ok(not has_function_privilege('anon', 'public.mark_poem_duplicate(uuid,uuid)', 'EXECUTE'), 'anon cannot mark duplicates');
select ok(not has_function_privilege('authenticated', 'public.free_slug(text,text,uuid)', 'EXECUTE'), 'slug helper is internal');
select throws_ok($$insert into slug_redirects (kind, old_slug, target_id) values ('poet', 'x', gen_random_uuid())$$, '42501', null, 'clients cannot write redirects');
reset role;
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-0000000000a2');
select throws_ok($$select * from find_similar_poems('ኃይለኛ ነፋስ በሠማይ ላይ')$$, '42501', null, 'members cannot run the duplicate check');
select throws_ok($$select mark_poem_duplicate('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000d1')$$, '42501', null, 'members cannot mark duplicates');
select throws_ok($$select set_poet_slug('00000000-0000-4000-8000-0000000000b1', 'x')$$, '42501', null, 'members cannot change slugs');
select throws_ok($$select set_category_seo('00000000-0000-4000-8000-0000000000c1', 'x', 'y')$$, '42501', null, 'members cannot change categories');

-- Moderators
select pg_temp.act_as('00000000-0000-4000-8000-0000000000a1');
select is((select right(id::text, 2) from find_similar_poems(E'ሀይለኛ ነፋስ በሰማይ ላይ ነፈሰ\nየአለም ብርሀን በልቤ ውስጥ ፈሰሰ\nህልሜን በስነ ጽሁፍ ጻፍኩት በማለዳ\nእንግዳ ሆኜ በራሴው ጓዳ') limit 1), 'd1', 'the same poem in another spelling is flagged');
select is((select same_opening from find_similar_poems(E'ሀይለኛ ነፋስ በሰማይ ላይ ነፈሰ\nየአለም ብርሀን በልቤ ውስጥ ፈሰሰ\nህልሜን በስነ ጽሁፍ ጻፍኩት በማለዳ\nእንግዳ ሆኜ በራሴው ጓዳ') limit 1), true, 'and recognised by its opening');
select is((select count(*)::int from find_similar_poems('ፍጹም የተለየ ጽሁፍ እዚህ አለ ስለ ባህርና ወንዝ')), 0, 'an unrelated poem is not flagged');
select mark_poem_duplicate('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000d1');
select mark_poem_duplicate('00000000-0000-4000-8000-0000000000d3', '00000000-0000-4000-8000-0000000000d2');
select is((select canonical_poem_id from poems where id = '00000000-0000-4000-8000-0000000000d3'), '00000000-0000-4000-8000-0000000000d1'::uuid, 'a copy of a copy points at the original');
select throws_ok($$select mark_poem_duplicate('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000d2')$$, '22023', null, 'the original cannot become a copy of its copy');
select is((select count(*)::int from jsonb_array_elements(sitemap_entries('poems', 1, 10000) -> 'items') i
  where (i ->> 'number')::int in (select poem_number from poems where canonical_poem_id is not null)), 0, 'copies are not in the sitemap');
select mark_poem_duplicate('00000000-0000-4000-8000-0000000000d2', null);
select is((select canonical_poem_id from poems where id = '00000000-0000-4000-8000-0000000000d2'), null, 'the mark can be cleared');

-- Slugs: unique, stable, and redirected
select is((select slug from poets where id = '00000000-0000-4000-8000-0000000000b1'), 'tsegaye-zztest', 'poet slug from the Latin name');
select is((select slug from poets where id = '00000000-0000-4000-8000-0000000000b2'), 'tsegaye-zztest-2', 'the same name gets a number');
select is(set_poet_slug('00000000-0000-4000-8000-0000000000b1', 'New Slug'), 'new-slug', 'a moderator can change a slug');
select is((select target_id from slug_redirects where kind = 'poet' and old_slug = 'tsegaye-zztest'), '00000000-0000-4000-8000-0000000000b1'::uuid, 'the old slug redirects');
select throws_ok($$select set_poet_slug('00000000-0000-4000-8000-0000000000b2', 'tsegaye-zztest')$$, '23505', null, 'a redirecting slug cannot be taken by another poet');
select throws_ok($$select set_poet_slug('00000000-0000-4000-8000-0000000000b2', 'new-slug')$$, '23505', null, 'a used slug cannot be taken');
select set_category_seo('00000000-0000-4000-8000-0000000000c1', null, 'አጭር መግቢያ');
select is((select slug || '|' || description_am from categories where id = '00000000-0000-4000-8000-0000000000c1'), 'zzcat|አጭር መግቢያ', 'category description is editable without moving the page');
reset role;
select pg_temp.act_as(null);

-- Search text follows edits ---------------------------------------------------
update poets set name_am = 'አዲስስም ሙከራዊ', name_en = 'Renamed' where id = '00000000-0000-4000-8000-0000000000b1';
select is((select slug from poets where id = '00000000-0000-4000-8000-0000000000b1'), 'new-slug', 'renaming a poet keeps the address');
select is(pg_temp.first_hit('አዲስስም ሙከራዊ'), 'd1', 'a renamed poet is found');
select ok((select search_text like '%renamed%' and search_text not like '%zztest%' from poems where id = '00000000-0000-4000-8000-0000000000d1'), 'and the old name is gone from the poem');
update categories set name_am = 'አዲስመደብ' where id = '00000000-0000-4000-8000-0000000000c1';
select ok((select bool_and(search_text like '%አዲስመደብ%') from poems where category_id = '00000000-0000-4000-8000-0000000000c1'), 'a renamed category reaches its poems');
update poems set body = E'ፍጹም አዲስ መስመር ተጻፈ', updated_at = '2020-01-01' where id = '00000000-0000-4000-8000-0000000000d2';
select is(pg_temp.first_hit('ፍፁም አዲስ መስመር'), 'd2', 'an edited poem is found by its new text');
select is((select count(*)::int from search_poems('ነፋስ ነፈሰ በማለዳ ላይ') where id = '00000000-0000-4000-8000-0000000000d2'), 0, 'and no longer by the old text');
select ok((select updated_at > '2026-01-01' from poems where id = '00000000-0000-4000-8000-0000000000d2'), 'an edit moves the last-changed date');
create temp table before_view as select updated_at from poems where id = '00000000-0000-4000-8000-0000000000d1';
select increment_poem_view('00000000-0000-4000-8000-0000000000d1');
select is((select updated_at from poems where id = '00000000-0000-4000-8000-0000000000d1'), (select updated_at from before_view), 'a view does not');
select is((select count(*)::int from audit_log where table_name in ('poems', 'poets')
  and (changed_columns && array['search_text', 'search_tsv', 'search_name'] or new_row ? 'search_text')), 0, 'derived columns stay out of the audit log');

-- Backfill and listings
select is((select count(*)::int from poems where search_text is null or search_text = '' or slug = ''), 0, 'no poem is missing search_text or a slug');
select is((select count(*)::int from poets where search_name is null or slug = ''), 0, 'no poet is missing search_name or a slug');
select is((select count(*)::int from list_public_poems(p_letter => 'የ') where id = '00000000-0000-4000-8000-0000000000d1'), 1, 'letter listing');
select ok((select bool_and(item_count > 0) from browse_letters()), 'only letters with content are listed');
select is((select count(*)::int from jsonb_array_elements(sitemap_entries('poets') -> 'items') i
  join poets po on po.slug = i ->> 'slug' where not exists (select 1 from poems p where p.poet_id = po.id)), 0, 'poets without poems are not in the sitemap');
select is((sitemap_entries('poems', 1, 1) -> 'items' -> 0 ->> 'number')::int, (select min(poem_number) from poems where canonical_poem_id is null), 'sitemap pages are ordered and sized');
select is(jsonb_array_length(sitemap_entries('poems', 2, 1) -> 'items'), 1, 'second sitemap page');

select * from finish();
rollback;
