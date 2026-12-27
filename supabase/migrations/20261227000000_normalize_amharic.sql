-- The single source of Amharic text normalization (docs/amharic-normalization.md).
-- Site search, duplicate checks, and the alphabetical index all use it.

-- The character map is generated from code points: each Ethiopic consonant owns
-- a block of 8 code points, one per vowel order, so a series is folded by its
-- offset instead of a hand-typed list.
do $do$
declare
  v_from text := '';
  v_to text := '';
  v_pair int[];
  v_order int;
  v_target int;
begin
  -- {series, folds to}: ሐ ኀ -> ሀ, ሠ -> ሰ, ዐ -> አ, ፀ -> ጸ
  foreach v_pair slice 1 in array array[
    [x'1210'::int, x'1200'::int],
    [x'1280'::int, x'1200'::int],
    [x'1220'::int, x'1230'::int],
    [x'12D0'::int, x'12A0'::int],
    [x'1340'::int, x'1338'::int]
  ] loop
    for v_order in 0..6 loop
      v_target := v_pair[2] + v_order;
      -- In the ሀ and አ series the 1st and 4th orders sound the same (ሀ = ሃ, አ = ኣ).
      if v_order = 3 and v_pair[2] in (x'1200'::int, x'12A0'::int) then
        v_target := v_pair[2];
      end if;
      v_from := v_from || chr(v_pair[1] + v_order);
      v_to := v_to || chr(v_target);
    end loop;
  end loop;
  -- ሃ -> ሀ, ኣ -> አ, and the 8th-order (labialized) letters ሗ -> ኋ, ሧ -> ሷ, ኇ -> ሇ.
  v_from := v_from || chr(x'1203'::int) || chr(x'12A3'::int)
    || chr(x'1217'::int) || chr(x'1227'::int) || chr(x'1287'::int);
  v_to := v_to || chr(x'1200'::int) || chr(x'12A0'::int)
    || chr(x'128B'::int) || chr(x'1237'::int) || chr(x'1207'::int);

  execute format($fn$
    create or replace function public.normalize_amharic(p_text text)
    returns text
    language sql
    immutable
    parallel safe
    set search_path = ''
    as $body$
      select
        -- "ስነ ጽሁፍ" and "ስነጽሁፍ" are one compound word, also after በ የ ለ ከ ስለ እንደ.
        regexp_replace(
          btrim(regexp_replace(
            -- 3. Punctuation, symbols, and the Ethiopic word space become spaces.
            regexp_replace(
              -- 2. Marks that are not letters disappear without leaving a gap.
              regexp_replace(
                -- 1. One Unicode form, lower case, one letter per sound.
                translate(lower(normalize(coalesce(p_text, ''), nfc)), %L, %L),
                '[\u135D-\u135F\u1390-\u1399\u0300-\u036F\u00AD\u0640\u02BC\u2018\u2019\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF''`]',
                '', 'g'),
              '[\u0001-\u002F\u003A-\u0040\u005B-\u0060\u007B-\u00BF\u1360-\u1368\u2000-\u206F\u2E00-\u2E7F\u3000-\u303F]',
              ' ', 'g'),
            '\s+', ' ', 'g')),
          '(^| )((?:ስለ|እንደ|[በየለከ])?ስነ) (?=[^ ])', '\1\2', 'g')
    $body$
  $fn$, v_from, v_to);
end;
$do$;

-- The same text without spaces, so a phrase matches whatever its spacing,
-- line breaks, and hyphens.
create or replace function public.compact_amharic(p_text text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select replace(public.normalize_amharic(p_text), ' ', '');
$$;

-- The letter a text is filed under: the first order of its first fidel, with
-- homophone series merged (ሐ and ኀ under ሀ). '#' for anything else.
create or replace function public.first_fidel(p_text text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when c.code between x'1200'::int and x'135A'::int then
      case (c.code - x'1200'::int) / 8
        when 9 then chr(x'1240'::int)   -- ቈ under ቀ
        when 11 then chr(x'1250'::int)  -- ቘ under ቐ
        when 17 then chr(x'1200'::int)  -- ኋ under ሀ
        when 22 then chr(x'12A8'::int)  -- ኰ under ከ
        when 24 then chr(x'12B8'::int)  -- ዀ under ኸ
        when 34 then chr(x'1308'::int)  -- ጐ under ገ
        else chr(x'1200'::int + ((c.code - x'1200'::int) / 8) * 8)
      end
    else '#'
  end
  from (select coalesce(ascii(nullif(public.normalize_amharic(p_text), '')), 0) as code) c;
$$;

revoke execute on function public.normalize_amharic(text) from public;
revoke execute on function public.compact_amharic(text) from public;
revoke execute on function public.first_fidel(text) from public;
grant execute on function public.normalize_amharic(text) to anon, authenticated, service_role;
grant execute on function public.compact_amharic(text) to anon, authenticated, service_role;
grant execute on function public.first_fidel(text) to anon, authenticated, service_role;
