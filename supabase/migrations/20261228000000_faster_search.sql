-- Faster and more forgiving search.
--
-- 1. Search stays fast right after poems are added or edited. New index entries
--    used to wait in an unsorted queue that every search had to read through,
--    which took seconds in a large library.
-- 2. The search goes from exact to approximate and stops once it has an answer.
-- 3. Mistakes are found: a wrong vowel, a missing letter, one wrong word, or a
--    poet's names in the other order.
-- 4. The order and the number of results are stable, so pages do not overlap.
create extension if not exists fuzzystrmatch with schema extensions;

-- The consonants of a normalized text: every fidel in its first order. Most
-- typing mistakes are a wrong order (ሰለም for ሰላም). Only for near matches:
-- normalize_amharic() alone decides which spellings are equal.
do $do$
declare
  v_from text := '';
  v_to text := '';
  v_block int;
  v_order int;
  v_base int;
begin
  for v_block in 0..42 loop
    -- Labialized series join their parent: ቈ ቀ, ቘ ቐ, ኈ ኀ, ኰ ከ, ዀ ኸ, ጐ ገ.
    v_base := case when v_block in (9, 11, 17, 22, 24, 34) then v_block - 1 else v_block end;
    for v_order in 0..7 loop
      if v_order > 0 or v_base <> v_block then
        v_from := v_from || chr(x'1200'::int + v_block * 8 + v_order);
        v_to := v_to || chr(x'1200'::int + v_base * 8);
      end if;
    end loop;
  end loop;
  execute format($fn$
    create function public.amharic_skeleton(p_text text)
    returns text
    language sql
    immutable
    parallel safe
    -- No "set search_path", so that Postgres can inline it: it runs for every title.
    as $body$ select pg_catalog.translate(p_text, %L, %L) $body$
  $fn$, v_from, v_to);
end;
$do$;

-- The names that were probably meant, with the number of mistakes. Every word
-- typed must be close to a word of the name, in any order: one letter off, or
-- two in a long word. All names go through one query, which is far quicker than
-- one call per name.
create function public.near_names(p_words text[], p_ids uuid[], p_names text[])
returns table (id uuid, distance integer)
language sql
immutable
parallel safe
set search_path = public, extensions, pg_temp
as $$
  -- Materialized: otherwise the skeletons are worked out again for every pair.
  with typed as materialized (
    select n, word, public.amharic_skeleton(word) as skeleton, case
        when char_length(word) > 40 then 0
        -- A fidel is a whole syllable, so Amharic words are shorter than Latin ones.
        when word ~ '[a-z]' then case when char_length(word) < 4 then 0 when char_length(word) < 8 then 1 else 2 end
        else case when char_length(word) < 3 then 0 when char_length(word) < 6 then 1 else 2 end
      end as allowed
    from unnest(p_words) with ordinality t(word, n)
    where cardinality(p_words) between 1 and 4
  ),
  names as materialized (
    select x.id, w.word, public.amharic_skeleton(w.word) as skeleton
    from unnest(p_ids, p_names) x(id, name), unnest(string_to_array(left(x.name, 200), ' ')) w(word)
  ),
  pairs as (
    select names.id, typed.n, min(case
        when starts_with(names.word, typed.word) then 0
        when typed.allowed > 0 and names.skeleton = typed.skeleton then 1
        when typed.allowed > 0
          then levenshtein_less_equal(left(names.word, 60), typed.word, typed.allowed)
        else 99
      end) as mistakes, min(typed.allowed) as allowed
    from names cross join typed
    group by names.id, typed.n
  )
  select pairs.id, sum(mistakes)::int
  from pairs
  group by pairs.id
  having bool_and(mistakes <= allowed);
$$;

-- The words of a name search. "<poet> ግጥም" is how people look for a poet.
create function public.name_query_words(p_query text)
returns text[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  select coalesce(array_agg(w order by n), '{}')
  from unnest(string_to_array(public.normalize_amharic(left(p_query, 200)), ' ')) with ordinality t(w, n)
  where w <> '' and w !~ '^(የ?ግጥም|የ?ግጥሞች|poems?|poetry)$';
$$;

-- Poets by name in either script, best match first. Mistakes are only accepted
-- when nobody's name fits as typed.
create function public.search_poets(p_query text, p_limit integer default 8, p_published_only boolean default false,
  p_near boolean default true)
returns table (id uuid, slug text, name_am text, name_en text, poem_count bigint, score real)
language plpgsql
stable
set search_path = public, extensions, pg_temp
as $$
#variable_conflict use_column
declare
  v_words text[] := public.name_query_words(p_query);
  v_compact text := array_to_string(v_words, '');
  v_patterns text[];
  v_limit int := greatest(1, least(coalesce(p_limit, 8), 200));
begin
  if char_length(v_compact) < 2 then
    return;
  end if;
  -- Normalized text holds no % or _, so it is safe inside a pattern.
  select array_agg('% ' || w || '%') into v_patterns from unnest(v_words) w;

  return query
  with named as (
    select po.*, strpos(replace(po.search_name, ' ', ''), v_compact) as place,
      ' ' || po.search_name like all (v_patterns) as every_word
    from public.poets po
    where replace(po.search_name, ' ', '') like '%' || v_compact || '%'
       or ' ' || po.search_name like all (v_patterns)
  ),
  scored as (
    select n.*, (select count(*) from public.poems p where p.poet_id = n.id) as poems,
      (case
        when v_compact in (public.compact_amharic(n.name_am), public.compact_amharic(n.name_en)) then 100
        when n.place = 1 then 90
        when n.every_word then 80
        else 70
      end)::real as score
    from named n
  )
  select s.id, s.slug, s.name_am, s.name_en, s.poems, s.score
  from scored s
  where s.poems > 0 or not coalesce(p_published_only, false)
  order by s.score desc, s.poems desc, s.search_name, s.id
  limit v_limit;
  if found or not coalesce(p_near, true) or cardinality(v_words) > 4 then
    return;
  end if;

  return query
  select po.id, po.slug, po.name_am, po.name_en, c.poems, (60 - 10 * n.distance)::real
  from public.near_names(v_words, (select array_agg(x.id order by x.id) from public.poets x),
    (select array_agg(x.search_name order by x.id) from public.poets x)) n
  join public.poets po on po.id = n.id
  cross join lateral (select count(*) as poems from public.poems p where p.poet_id = po.id) c
  where c.poems > 0 or not coalesce(p_published_only, false)
  order by n.distance, c.poems desc, po.search_name, po.id
  limit v_limit;
end;
$$;

-- The poets page finds the same poets as the search box above it.
create or replace function public.list_public_poets(
  p_sort text default 'poems_desc', p_query text default null, p_letter text default null,
  p_limit integer default 12, p_offset integer default 0
)
returns table (id uuid, slug text, name_am text, name_en text, verified boolean,
  poems_count bigint, likes_count bigint, total_count bigint)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with term as (
    select nullif(public.compact_amharic(left(p_query, 200)), '') as q
  ),
  likes as (
    select poem_id, count(*) as n from public.favorites group by poem_id
  ),
  stats as (
    select po.id, po.slug, po.name_am, po.name_en, po.verified, po.search_name,
      count(p.id) as poems, coalesce(sum(l.n), 0)::bigint as likes,
      coalesce(sum(p.view_count), 0) as views
    from public.poets po
    cross join term
    left join public.poems p on p.poet_id = po.id
    left join likes l on l.poem_id = p.id
    where (term.q is null
        or (char_length(term.q) = 1 and po.search_name like term.q || '%')
        or po.id in (select f.id from public.search_poets(left(p_query, 200), 200) f))
      and (p_letter is null or po.first_fidel = p_letter)
    group by po.id
  )
  select s.id, s.slug, s.name_am, s.name_en, s.verified, s.poems, s.likes, count(*) over ()
  from stats s
  where p_letter is null or s.poems > 0
  order by
    case when p_sort = 'poems_desc' then s.poems end desc,
    case when p_sort = 'poems_asc' then s.poems end asc,
    case when p_sort = 'likes_desc' then s.likes end desc,
    case when p_sort = 'likes_asc' then s.likes end asc,
    case when p_sort = 'views_desc' then s.views end desc,
    s.search_name, s.id
  limit greatest(1, least(coalesce(p_limit, 12), 100))
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- Same result as before, now through search_poets().
create or replace function public.search_directory(p_query text, p_limit integer default 6)
returns table (kind text, id uuid, slug text, name_am text, name_en text, poem_count bigint)
language plpgsql
stable
set search_path = public, extensions, pg_temp
as $$
#variable_conflict use_column
declare
  v_words text[] := public.name_query_words(p_query);
  v_compact text := array_to_string(v_words, '');
  v_limit int := greatest(1, least(coalesce(p_limit, 6), 20));
begin
  if char_length(v_compact) < 2 then
    return;
  end if;
  return query
  select 'poet'::text, s.id, s.slug, s.name_am, s.name_en, s.poem_count
  from public.search_poets(p_query, v_limit, true) s;
  return query
  with named as (
    select c.id, c.slug, c.name_am, c.name_en,
      public.normalize_amharic(concat_ws(' ', c.name_am, c.name_en)) as search_name,
      (select count(*) from public.poems p where p.category_id = c.id) as n
    from public.categories c
  ),
  fitting as (
    select x.id, 0 as distance from named x where replace(x.search_name, ' ', '') like '%' || v_compact || '%'
  )
  select 'category'::text, x.id, x.slug, x.name_am, x.name_en, x.n
  from named x
  join (
    select * from fitting
    union all
    select m.* from public.near_names(v_words, (select array_agg(y.id order by y.id) from named y),
      (select array_agg(y.search_name order by y.id) from named y)) m
    where not exists (select 1 from fitting)
  ) f on f.id = x.id
  where x.n > 0
  order by f.distance, x.n desc, x.name_am
  limit v_limit;
end;
$$;

-- A word counts more in the title than in the poet's name, a tag, or the body.
create or replace function public.sync_poem_search()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_poet text;
  v_labels text;
begin
  select search_name into v_poet from public.poets where id = new.poet_id;
  select concat_ws(' ', (select public.normalize_amharic(concat_ws(' ', name_am, name_en))
       from public.categories where id = new.category_id),
    public.normalize_amharic(array_to_string(new.tags, ' '))) into v_labels;
  new.search_title := public.normalize_amharic(public.poem_display_title(new.title, new.body));
  new.search_body := public.normalize_amharic(new.body);
  new.search_compact := replace(public.normalize_amharic(new.title) || new.search_body, ' ', '');
  new.search_text := concat_ws(' ', new.search_title, new.search_body, v_poet, v_labels);
  new.search_tsv := setweight(to_tsvector('simple'::regconfig, new.search_title), 'A')
    || setweight(to_tsvector('simple'::regconfig, coalesce(v_poet, '')), 'B')
    || setweight(to_tsvector('simple'::regconfig, coalesce(v_labels, '')), 'C')
    || setweight(to_tsvector('simple'::regconfig, new.search_body), 'D');
  new.first_fidel := public.first_fidel(public.poem_display_title(new.title, new.body));
  return new;
end;
$$;

-- Write new entries straight into the search indexes. Publishing a poem takes a
-- few milliseconds more; searching no longer reads a queue of recent changes.
alter index public.poems_search_title_trgm_idx set (fastupdate = off);
alter index public.poems_search_body_trgm_idx set (fastupdate = off);
alter index public.poems_search_compact_trgm_idx set (fastupdate = off);
alter index public.poems_search_tsv_idx set (fastupdate = off);
alter index public.poets_search_name_trgm_idx set (fastupdate = off);

-- Refreshing the search text is not an edit. poems_touch_updated_at compares
-- the poem's own columns, so the last-changed dates stay as they are.
update public.poems set search_text = null;

create index poems_title_skeleton_trgm_idx on public.poems
  using gin (public.amharic_skeleton(search_title) extensions.gin_trgm_ops) with (fastupdate = off);

-- As before, and the closest line is marked when no line matches exactly.
create or replace function public.search_snippet(
  p_body text, p_compact text, p_lines text[], p_words text[]
)
returns jsonb
language plpgsql
immutable
parallel safe
set search_path = ''
as $$
declare
  v_lines text[];
  v_keys text[] := '{}';
  v_hits boolean[] := '{}';
  v_all text := '';
  v_pos int;
  v_at int := 1;
  v_first int;
  v_from int;
  v_count int;
  v_near real;
  v_nearest real := 0.3;
  i int;
begin
  select array_agg(btrim(l, E' \t\r') order by n) into v_lines
  from unnest(string_to_array(p_body, E'\n')) with ordinality as t(l, n)
  where btrim(l, E' \t\r') <> '';
  v_count := coalesce(array_length(v_lines, 1), 0);

  for i in 1..v_count loop
    v_keys[i] := public.compact_amharic(v_lines[i]);
    v_all := v_all || v_keys[i];
  end loop;

  v_pos := strpos(v_all, p_compact);
  for i in 1..v_count loop
    if v_pos > 0 then
      v_hits[i] := v_at < v_pos + char_length(p_compact) and v_at + char_length(v_keys[i]) > v_pos;
    else
      v_hits[i] := exists (select 1 from unnest(p_lines) l where strpos(v_keys[i], l) > 0);
    end if;
    v_at := v_at + char_length(v_keys[i]);
    if v_hits[i] and v_first is null then v_first := i; end if;
  end loop;

  -- One line that is nearly what was typed says more than every line that
  -- happens to share a word with it.
  if v_first is null and char_length(p_compact) between 6 and 200 then
    for i in 1..v_count loop
      v_near := extensions.similarity(v_keys[i], p_compact);
      if v_near > v_nearest then
        v_nearest := v_near;
        v_first := i;
      end if;
    end loop;
    if v_first is not null then v_hits[v_first] := true; end if;
  end if;

  if v_first is null then
    for i in 1..v_count loop
      v_hits[i] := exists (select 1 from unnest(p_words) w where strpos(v_keys[i], w) > 0);
      if v_hits[i] and v_first is null then v_first := i; end if;
    end loop;
  end if;

  v_from := greatest(1, coalesce(v_first, 1) - 1);
  return coalesce((
    select jsonb_agg(jsonb_build_object('t', v_lines[n], 'h', v_hits[n]) order by n)
    from generate_series(v_from,
      least(v_count, v_from + case when v_first is null then 2 else 5 end)) n
  ), '[]'::jsonb);
end;
$$;

-- Dropped rather than overloaded: the REST API cannot choose between two
-- functions of the same name. Calls without a category keep working.
drop function public.search_poems(text, integer, integer);

-- Published poems, best first. Scores:
--   100 title, 95 title begins so, 90 in the title, 85 poet's full name,
--   80 the words stand in the poem, 60-78 some pasted lines, 65 poet,
--   40-60 all words, 10-74 near matches (match_type 'similar').
-- Runs with the caller's rights; `poems` holds published poems only. Disputed
-- poems are left out, as before. total_count stops at 1,000.
create function public.search_poems(
  p_query text, p_limit integer default 20, p_offset integer default 0,
  p_category_id uuid default null
)
returns table (
  id uuid, poem_number integer, slug text, title text, body text,
  category_id uuid, category_slug text, category_name_am text, category_name_en text,
  tags text[], attribution_status public.attribution_status,
  poet_id uuid, poet_slug text, poet_name_am text, poet_name_en text,
  created_at timestamptz, snippet jsonb, match_type text, score real, total_count bigint
)
language plpgsql
stable
set search_path = public, extensions, pg_temp
set pg_trgm.word_similarity_threshold = '0.55'
set pg_trgm.similarity_threshold = '0.3'
as $$
#variable_conflict use_column
declare
  c_max constant int := 1000;
  -- 1,000 characters are more than enough to identify a poem.
  v_raw text := left(coalesce(p_query, ''), 1000);
  v_norm text := public.normalize_amharic(v_raw);
  v_compact text := replace(v_norm, ' ', '');
  v_length int := char_length(v_compact);
  v_skeleton text := public.amharic_skeleton(v_norm);
  v_lines text[];
  v_words text[];
  v_terms text[];
  v_all tsquery;
  v_most tsquery;
  v_ids uuid[] := '{}';
  v_kinds text[] := '{}';
  v_scores real[] := '{}';
  v_more_ids uuid[];
  v_more_kinds text[];
  v_more_scores real[];
  v_sure boolean;
  v_poets uuid[];
begin
  if v_length < 2 then
    return;
  end if;

  -- Pasted text can hold more than the poem (a title, a name, a link), so its
  -- longer lines are also tried one by one.
  select coalesce((array_agg(l))[1:12], '{}') into v_lines from (
    select distinct public.compact_amharic(x) as l
    from unnest(string_to_array(v_raw, E'\n')) x
  ) s where char_length(l) >= 8;
  select coalesce(array_agg(w order by n), '{}') into v_words
  from unnest(string_to_array(v_norm, ' ')) with ordinality t(w, n) where char_length(w) >= 2;

  -- 1. As typed: in the title, in the poem, or the poet's name. Two letters are
  -- in nearly every poem, so they only count at the start of a title's word.
  select array_agg(h.id), array_agg(h.kind), array_agg(h.score)
  into v_more_ids, v_more_kinds, v_more_scores
  from (
    (select p.id, 'title'::text as kind, (case
         when replace(p.search_title, ' ', '') = v_compact then 100
         when p.search_title like v_norm || '%' then 95
         else 90 end)::real as score
     from public.poems p
     where p.search_title like v_norm || '%' or p.search_title like '% ' || v_norm || '%'
        or replace(p.search_title, ' ', '') = v_compact
     order by 3 desc, p.poem_number limit c_max)
    union all
    (select p.id, 'phrase', (case
         when strpos(replace(p.search_title, ' ', ''), v_compact) > 0 then 88 else 80 end)::real
     from public.poems p
     where v_length > 2 and p.search_compact like '%' || v_compact || '%'
       and (p_category_id is null or p.category_id = p_category_id)
       and p.attribution_status <> 'disputed'
     order by p.poem_number limit c_max)
  ) h;
  v_ids := coalesce(v_more_ids, '{}');
  v_kinds := coalesce(v_more_kinds, '{}');
  v_scores := coalesce(v_more_scores, '{}');
  v_sure := cardinality(v_ids) > 0;

  -- Anything less exact is noise once a whole line was found, and out of reach
  -- once a common word has filled every page.
  if not (v_sure and v_length >= 12) and cardinality(v_ids) < c_max then
    -- 2. Some of the pasted lines, the poet, or all the words in any order.
    select string_agg('''' || replace(w, '''', '''''') || '''' || case when n = cardinality(v_words) then ':*' else '' end,
      ' & ' order by n)::tsquery
    into v_all from unnest(v_words[1:20]) with ordinality t(w, n);

    select array_agg(h.id), array_agg(h.kind), array_agg(h.score)
    into v_more_ids, v_more_kinds, v_more_scores
    from (
      (select p.id, 'lines'::text as kind, least(60 + 2 * count(*), 78)::real as score
       from unnest(v_lines) l
       join public.poems p on p.search_compact like '%' || l || '%'
       where cardinality(v_lines) > 1 or l <> v_compact
       group by p.id order by count(*) desc, min(p.poem_number) limit c_max)
      union all
      (select p.id, 'poet', (case when s.score = 100 then 85 else 65 end)::real
       from public.search_poets(v_norm, 5, true, false) s
       join public.poems p on p.poet_id = s.id
       where s.score >= 80 or not v_sure
       order by s.score desc, p.poem_number limit c_max)
      union all
      (select w.id, 'words', (40 + least(20, 20 * w.rank))::real
       from (
         select p.id, p.poem_number, ts_rank('{0.1, 0.4, 0.6, 1.0}', p.search_tsv, v_all) as rank
         from public.poems p
         where p.search_tsv @@ v_all
           and (p_category_id is null or p.category_id = p_category_id)
           and p.attribution_status <> 'disputed'
         order by p.poem_number limit c_max
       ) w)
    ) h;
    v_ids := v_ids || coalesce(v_more_ids, '{}');
    v_kinds := v_kinds || coalesce(v_more_kinds, '{}');
    v_scores := v_scores || coalesce(v_more_scores, '{}');

    -- 3. Near matches, only when nothing reads as typed.
    if not v_sure and not ('lines' = any (v_kinds)) and v_length >= 3 then
      -- All the words but one: a single word was misremembered or mistyped.
      if cardinality(v_words) between 3 and 10 then
        select array_agg('''' || replace(w, '''', '''''') || '''' order by n) into v_terms
        from unnest(v_words) with ordinality t(w, n);
        select string_agg('(' || (
            select string_agg(v_terms[k], ' & ') from generate_series(1, cardinality(v_terms)) k where k <> gone
          ) || ')', ' | ')::tsquery
        into v_most from generate_series(1, cardinality(v_terms)) gone;
      end if;

      -- A misspelled poet: their poems, as if the name had been right.
      if v_kinds = '{}' and cardinality(v_words) <= 3 then
        select array_agg(p.id order by s.score desc, p.poem_number) into v_poets
        from public.search_poets(v_norm, 3, true) s join public.poems p on p.poet_id = s.id;
        v_ids := v_ids || coalesce(v_poets[1:c_max], '{}');
        v_kinds := array_fill('poet'::text, array[cardinality(v_ids)]);
        v_scores := array_fill(65::real, array[cardinality(v_ids)]);
      end if;

      select array_agg(h.id), array_agg(h.score)
      into v_more_ids, v_more_scores
      from (
        (select t.id, (74 - 8 * t.distance)::real as score
         from (
           select p.id, p.poem_number, extensions.levenshtein_less_equal(
             replace(p.search_title, ' ', ''), v_compact, greatest(1, v_length / 4)) as distance
           from public.poems p
           where v_length <= 60 and char_length(p.search_title) <= 120
             and (public.amharic_skeleton(p.search_title) % v_skeleton or p.search_title % v_norm)
         ) t
         where t.distance <= greatest(1, v_length / 4)
         order by t.distance, t.poem_number limit 100)
        union all
        (select m.id, (10 + 40 * word_similarity(v_norm, m.search_body))::real
         from (
           select p.id, p.search_body from public.poems p
           where p.search_tsv @@ v_most order by p.poem_number limit 200
         ) m)
      ) h;

      -- Reading every similar poem is the slowest step, so it comes last.
      if coalesce((select max(s) from unnest(v_more_scores) s), 0) < 40
        and not ('words' = any (v_kinds)) and not ('poet' = any (v_kinds))
        and char_length(v_norm) between 4 and 400 then
        select v_more_ids || array_agg(h.id), v_more_scores || array_agg(h.score)
        into v_more_ids, v_more_scores
        from (
          select p.id, (10 + 40 * greatest(
            word_similarity(v_norm, p.search_title), word_similarity(v_norm, p.search_body)))::real as score
          from public.poems p
          where v_norm <% p.search_title or v_norm <% p.search_body
          order by 2 desc, p.poem_number limit 100
        ) h;
      end if;
      v_ids := v_ids || coalesce(v_more_ids, '{}');
      v_kinds := v_kinds || array_fill('similar'::text, array[coalesce(cardinality(v_more_ids), 0)]);
      v_scores := v_scores || coalesce(v_more_scores, '{}');
    end if;
  end if;

  return query
  with best as (
    select distinct on (h.id) h.id, h.kind, h.score
    from unnest(v_ids, v_kinds, v_scores) h(id, kind, score)
    order by h.id, h.score desc, h.kind
  ),
  page as (
    select p.*, b.kind, b.score as best_score, count(*) over () as total
    from best b join public.poems p on p.id = b.id
    where p.attribution_status <> 'disputed'
      and (p_category_id is null or p.category_id = p_category_id)
    order by b.score desc, (p.canonical_poem_id is not null), p.poem_number
    limit greatest(1, least(coalesce(p_limit, 20), 50))
    offset greatest(0, least(coalesce(p_offset, 0), c_max))
  )
  -- The opening is enough for a result; the poem's own page has the rest.
  select p.id, p.poem_number, p.slug, p.title, left(p.body, 400),
    c.id, c.slug, c.name_am, c.name_en, p.tags, p.attribution_status,
    po.id, po.slug, po.name_am, po.name_en, p.created_at,
    public.search_snippet(p.body, v_compact, v_lines, v_words),
    p.kind, p.best_score, least(p.total, c_max)
  from page p
  join public.poets po on po.id = p.poet_id
  left join public.categories c on c.id = p.category_id
  order by p.best_score desc, (p.canonical_poem_id is not null), p.poem_number;
end;
$$;
-- PostgREST applies this to the whole request.
alter function public.search_poems(text, integer, integer, uuid) set statement_timeout = '4s';

revoke execute on function public.amharic_skeleton(text) from public;
revoke execute on function public.near_names(text[], uuid[], text[]) from public;
revoke execute on function public.name_query_words(text) from public;
revoke execute on function public.search_poets(text, integer, boolean, boolean) from public;
revoke execute on function public.search_poems(text, integer, integer, uuid) from public;
grant execute on function public.amharic_skeleton(text) to anon, authenticated, service_role;
grant execute on function public.near_names(text[], uuid[], text[]) to anon, authenticated, service_role;
grant execute on function public.name_query_words(text) to anon, authenticated, service_role;
grant execute on function public.search_poets(text, integer, boolean, boolean) to anon, authenticated, service_role;
grant execute on function public.search_poems(text, integer, integer, uuid) to anon, authenticated, service_role;
