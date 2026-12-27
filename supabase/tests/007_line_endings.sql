begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();

-- What counts as an ending ------------------------------------------------------
select results_eq($$select letter, line_count from line_endings(E'ሰላም ለሀገሬ ና።\nመጣ ዛሬ ና፣\n\nልቤ ሰማ') order by letter$$,
  $$values ('ማ'::text, 1), ('ና', 2)$$, 'punctuation and empty lines are ignored, repeats are counted');
select is((select string_agg(letter, '' order by letter) from line_endings(E'ና\nን')), 'ናን', 'the vowel matters: ና and ን are two endings');
select is((select string_agg(letter, '') from line_endings(E'አንበሣ\nአንበሳ')), 'ሳ', 'equal spellings are one ending');
select is((select count(*)::int from line_endings(E'hello\n12\n...\n')), 0, 'only fidel endings count');
select is((select count(*)::int from line_endings(null)), 0, 'no text, no endings');
select is((select string_agg(letter || line_count, '') from line_endings(E'ቤት\r\nሰዓት\r\n')), 'ት2', 'Windows line breaks');

-- Fixtures ----------------------------------------------------------------------
insert into poets (id, name_am) values ('00000000-0000-4000-8000-0000000000e1', 'የመጨረሻፊደል ገጣሚ');
insert into poems (id, poet_id, title, body, source) values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000e1', 'አንድ', E'ሀ ዧ\nለ ዧ\nመ ዧ\nሰ ዧ\nረ ዧ', 's'),
  ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000e1', 'ሁለት', E'ቀ ዧ።\nበ ዥ', 's');

set local role anon;
select results_eq($$select right(id::text, 2), line_count, total_count from list_poems_by_line_ending('ዧ')$$,
  $$values ('f1'::text, 5, 2::bigint), ('f2', 1, 2::bigint)$$, 'most lines first, with the total');
select is((select cardinality(lines) from list_poems_by_line_ending('ዧ', 1)), 4, 'at most four lines are shown');
select is((select lines[1] from list_poems_by_line_ending('ዧ', 1, 1)), 'ቀ ዧ።', 'the line is shown as written');
select is((select count(*)::int from list_poems_by_line_ending('ዧ', 10, 5)), 0, 'nothing after the end');
select is((select family || poem_count from browse_line_endings() where letter = 'ዧ'), 'ዠ2', 'filed under its letter');
select is((select count(*)::int from list_poems_by_line_ending(null)) + (select count(*)::int from list_poems_by_line_ending('%')), 0, 'no wildcard, no null');
select throws_ok('select * from poem_line_endings', '42501', null, 'the table itself is closed');
select throws_ok($$insert into poem_line_endings values ('00000000-0000-4000-8000-0000000000f1', 'ሀ', 1)$$, '42501', null, 'and cannot be written');
reset role;

-- Edits and takedowns --------------------------------------------------------------
update poems set body = 'ቀ ዥ' where id = '00000000-0000-4000-8000-0000000000f2';
select is((select string_agg(letter, '') from poem_line_endings where poem_id = '00000000-0000-4000-8000-0000000000f2'), 'ዥ', 'an edit replaces the endings');
delete from poems where id = '00000000-0000-4000-8000-0000000000f1';
select is((select count(*)::int from list_poems_by_line_ending('ዧ')), 0, 'a removed poem disappears');
select ok((select relrowsecurity from pg_class where oid = 'poem_line_endings'::regclass), 'row level security is on');

select * from finish();
rollback;
