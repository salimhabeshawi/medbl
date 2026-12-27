-- Verse search: a pasted line, couplet, or stanza finds its poem whatever the
-- punctuation, spacing, or homophone spelling.
create extension if not exists pg_trgm with schema extensions;

alter table public.poets
  add column search_name text,
  add column first_fidel text;
alter table public.poems
  add column search_title text,
  add column search_body text,
  add column search_compact text,
  add column search_text text,
  add column search_tsv tsvector,
  add column first_fidel text;

-- Derived columns are not edits: keep them out of the audit log.
create or replace function public.log_audit_event()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  c_derived constant text[] := array['search_title', 'search_body', 'search_compact',
    'search_text', 'search_tsv', 'search_name', 'first_fidel'];
  v_old jsonb := null;
  v_new jsonb := null;
  v_row_id text := null;
  v_changed text[] := null;
begin
  if tg_op = 'INSERT' then
    v_new := to_jsonb(new) - c_derived;
    v_row_id := coalesce(v_new ->> 'id', '');
  elsif tg_op = 'DELETE' then
    v_old := to_jsonb(old) - c_derived;
    v_row_id := coalesce(v_old ->> 'id', '');
  else
    v_old := to_jsonb(old) - c_derived;
    v_new := to_jsonb(new) - c_derived;
    v_row_id := coalesce(v_new ->> 'id', v_old ->> 'id', '');

    select array_agg(k order by k)
    into v_changed
    from (
      select coalesce(o.key, n.key) as k
      from jsonb_each(v_old) o
      full outer join jsonb_each(v_new) n on n.key = o.key
      where o.value is distinct from n.value
        and coalesce(o.key, n.key) <> 'updated_at'
    ) diff;

    if v_changed is null or array_length(v_changed, 1) = 0 then
      return new;
    end if;

    -- Skip poem view-count-only increments to avoid bloating audit_log
    if tg_table_name = 'poems' and v_changed = array['view_count']::text[] then
      return new;
    end if;

    -- For profiles, audit ONLY role / ban mutations
    if tg_table_name = 'profiles' and not (v_changed && array['role', 'banned_at', 'banned_reason']::text[]) then
      return new;
    end if;
  end if;

  insert into public.audit_log (actor_id, table_name, operation, row_id, old_row, new_row, changed_columns)
  values ((select auth.uid()), tg_table_name, tg_op, v_row_id, v_old, v_new, v_changed);

  return coalesce(new, old);
end;
$function$;

create or replace function public.sync_poet_search()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.search_name := btrim(public.normalize_amharic(new.name_am) || ' ' || public.normalize_amharic(new.name_en));
  new.first_fidel := public.first_fidel(new.name_am);
  return new;
end;
$$;

create or replace function public.sync_poem_search()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.search_title := public.normalize_amharic(public.poem_display_title(new.title, new.body));
  new.search_body := public.normalize_amharic(new.body);
  new.search_compact := replace(public.normalize_amharic(new.title) || new.search_body, ' ', '');
  new.search_text := concat_ws(' ', new.search_title, new.search_body,
    (select search_name from public.poets where id = new.poet_id),
    (select public.normalize_amharic(concat_ws(' ', name_am, name_en))
       from public.categories where id = new.category_id),
    public.normalize_amharic(array_to_string(new.tags, ' ')));
  new.search_tsv := to_tsvector('simple'::regconfig, new.search_text);
  new.first_fidel := public.first_fidel(public.poem_display_title(new.title, new.body));
  return new;
end;
$$;

-- A renamed poet or category reaches the search text of every poem using it.
create or replace function public.refresh_poem_search()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_table_name = 'poets' then
    update public.poems set search_text = null where poet_id = new.id;
  else
    update public.poems set search_text = null where category_id = new.id;
  end if;
  return null;
end;
$$;

revoke execute on function public.sync_poet_search() from public, anon, authenticated;
revoke execute on function public.sync_poem_search() from public, anon, authenticated;
revoke execute on function public.refresh_poem_search() from public, anon, authenticated;

create trigger poets_sync_search before insert or update of name_am, name_en, search_name on public.poets
  for each row execute function public.sync_poet_search();
create trigger poems_sync_search
  before insert or update of title, body, tags, poet_id, category_id, search_text on public.poems
  for each row execute function public.sync_poem_search();
create trigger poets_refresh_poem_search after update of name_am, name_en on public.poets
  for each row when (old.search_name is distinct from new.search_name)
  execute function public.refresh_poem_search();
create trigger categories_refresh_poem_search after update of name_am, name_en on public.categories
  for each row when ((old.name_am, old.name_en) is distinct from (new.name_am, new.name_en))
  execute function public.refresh_poem_search();

update public.poets set search_name = null;
update public.poems set search_text = null;

alter table public.poets
  alter column search_name set not null,
  alter column first_fidel set not null;
alter table public.poems
  alter column search_title set not null,
  alter column search_body set not null,
  alter column search_compact set not null,
  alter column search_text set not null,
  alter column search_tsv set not null,
  alter column first_fidel set not null;

create index poems_search_title_trgm_idx on public.poems using gin (search_title extensions.gin_trgm_ops);
create index poems_search_body_trgm_idx on public.poems using gin (search_body extensions.gin_trgm_ops);
create index poems_search_compact_trgm_idx on public.poems using gin (search_compact extensions.gin_trgm_ops);
create index poems_search_tsv_idx on public.poems using gin (search_tsv);
create index poems_title_exact_idx on public.poems ((replace(search_title, ' ', '')));
create index poems_body_head_idx on public.poems ((left(replace(search_body, ' ', ''), 200)));
create index poems_first_fidel_idx on public.poems (first_fidel, search_title);
create index poets_search_name_trgm_idx on public.poets using gin (search_name extensions.gin_trgm_ops);
create index poets_first_fidel_idx on public.poets (first_fidel, search_name);

-- The lines around a match, each marked as matching or not:
-- [{"t": "line", "h": true}, ...]. The text is the poem's own, never folded.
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
  i int;
begin
  select array_agg(btrim(l, E' \t\r') order by n) into v_lines
  from unnest(string_to_array(p_body, E'\n')) with ordinality as t(l, n)
  where btrim(l, E' \t\r') <> '';

  for i in 1..coalesce(array_length(v_lines, 1), 0) loop
    v_keys[i] := public.compact_amharic(v_lines[i]);
    v_all := v_all || v_keys[i];
  end loop;

  v_pos := strpos(v_all, p_compact);
  for i in 1..coalesce(array_length(v_lines, 1), 0) loop
    if v_pos > 0 then
      v_hits[i] := v_at < v_pos + char_length(p_compact) and v_at + char_length(v_keys[i]) > v_pos;
    else
      v_hits[i] := exists (select 1 from unnest(p_lines) l where strpos(v_keys[i], l) > 0)
        or exists (select 1 from unnest(p_words) w where strpos(v_keys[i], w) > 0);
    end if;
    v_at := v_at + char_length(v_keys[i]);
    if v_hits[i] and v_first is null then v_first := i; end if;
  end loop;

  v_from := greatest(1, coalesce(v_first, 1) - 1);
  return coalesce((
    select jsonb_agg(jsonb_build_object('t', v_lines[n], 'h', v_hits[n]) order by n)
    from generate_series(v_from,
      least(array_length(v_lines, 1), v_from + case when v_first is null then 2 else 5 end)) n
  ), '[]'::jsonb);
end;
$$;

drop function public.search_poems(text, integer);

-- Ranking: exact title, phrase anywhere, some pasted lines, poet name, near
-- matches, then words. Runs with the caller's rights; `poems` holds published
-- poems only. Disputed poems are left out, as before.
create function public.search_poems(
  p_query text, p_limit integer default 20, p_offset integer default 0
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
as $$
#variable_conflict use_column
declare
  -- 1,000 characters are more than enough to identify a poem.
  v_raw text := left(coalesce(p_query, ''), 1000);
  v_norm text := public.normalize_amharic(v_raw);
  v_compact text := replace(v_norm, ' ', '');
  v_name text;
  v_lines text[];
  v_words text[];
  v_strong uuid[];
  v_weak boolean;
begin
  if char_length(v_compact) < 2 then
    return;
  end if;

  -- Pasted text can hold more than the poem (a title, a name, a link), so its
  -- longer lines are also tried one by one.
  select array_agg(l) into v_lines from (
    select distinct public.compact_amharic(x) as l
    from unnest(string_to_array(v_raw, E'\n')) x
  ) s where char_length(l) >= 8;
  v_lines := coalesce(v_lines[1:12], '{}');
  select coalesce(array_agg(w), '{}') into v_words
  from unnest(string_to_array(v_norm, ' ')) w where char_length(w) >= 2;

  -- "<poet> ግጥም" is how people look for a poet.
  v_name := replace(btrim(regexp_replace(v_norm,
    '(^| )(የ?ግጥም|የ?ግጥሞች|poems?|poetry)(?= |$)', ' ', 'g')), ' ', '');

  select array_agg(p.id) into v_strong from (
    select p.id from public.poems p
    where p.search_compact like '%' || v_compact || '%' limit 1
  ) p;
  -- Near matches are noise once a whole line has been found.
  v_weak := v_strong is null or char_length(v_compact) < 12;

  return query
  with hits as (
    (select p.id, 'title'::text as kind, 100::real as score
     from public.poems p where replace(p.search_title, ' ', '') = v_compact limit 300)
    union all
    (select p.id, 'phrase',
       (80 + case when strpos(replace(p.search_title, ' ', ''), v_compact) > 0 then 9 else 0 end)::real
     from public.poems p where p.search_compact like '%' || v_compact || '%' limit 300)
    union all
    (select p.id, 'lines', least(60 + 2 * count(*), 78)::real
     from unnest(v_lines) l
     join public.poems p on p.search_compact like '%' || l || '%'
     where cardinality(v_lines) > 1 or l <> v_compact
     group by p.id limit 300)
    union all
    (select p.id, 'poet', 50::real
     from public.poets po join public.poems p on p.poet_id = po.id
     where char_length(v_name) >= 2 and v_weak
       and (po.search_name like '%' || v_name || '%'
         or replace(po.search_name, ' ', '') like '%' || v_name || '%')
     limit 300)
    union all
    (select p.id, 'similar', (10 + 30 * greatest(
         word_similarity(v_norm, p.search_title), word_similarity(v_norm, p.search_body)))::real
     from public.poems p
     where v_weak and char_length(v_norm) between 4 and 400
       and (v_norm <% p.search_title or v_norm <% p.search_body)
     limit 300)
    union all
    (select p.id, 'words', (1 + least(8, 10 * ts_rank(p.search_tsv, q)))::real
     from plainto_tsquery('simple'::regconfig, v_norm) q
     join public.poems p on p.search_tsv @@ q
     where v_weak
     limit 300)
  ),
  best as (
    select distinct on (h.id) h.id, h.kind, h.score from hits h order by h.id, h.score desc
  ),
  page as (
    select p.*, b.kind, b.score as best_score, count(*) over () as total
    from best b join public.poems p on p.id = b.id
    where p.attribution_status <> 'disputed'
    order by b.score desc, (p.canonical_poem_id is not null), p.poem_number
    limit greatest(1, least(coalesce(p_limit, 20), 50))
    offset greatest(0, least(coalesce(p_offset, 0), 1000))
  )
  select p.id, p.poem_number, p.slug, p.title, p.body,
    c.id, c.slug, c.name_am, c.name_en, p.tags, p.attribution_status,
    po.id, po.slug, po.name_am, po.name_en, p.created_at,
    public.search_snippet(p.body, v_compact, v_lines, v_words),
    p.kind, p.best_score, p.total
  from page p
  join public.poets po on po.id = p.poet_id
  left join public.categories c on c.id = p.category_id
  order by p.best_score desc, (p.canonical_poem_id is not null), p.poem_number;
end;
$$;
-- PostgREST applies this to the whole request.
alter function public.search_poems(text, integer, integer) set statement_timeout = '4s';

-- Poets and categories for the search page and the suggestions.
create function public.search_directory(p_query text, p_limit integer default 6)
returns table (kind text, id uuid, slug text, name_am text, name_en text, poem_count bigint)
language plpgsql
stable
set search_path = public, extensions, pg_temp
as $$
#variable_conflict use_column
declare
  v_name text := replace(btrim(regexp_replace(public.normalize_amharic(left(coalesce(p_query, ''), 200)),
    '(^| )(የ?ግጥም|የ?ግጥሞች|poems?|poetry)(?= |$)', ' ', 'g')), ' ', '');
  v_limit int := greatest(1, least(coalesce(p_limit, 6), 20));
begin
  if char_length(v_name) < 2 then
    return;
  end if;
  return query
  (select 'poet'::text, po.id, po.slug, po.name_am, po.name_en,
     (select count(*) from public.poems p where p.poet_id = po.id) as n
   from public.poets po
   where replace(po.search_name, ' ', '') like '%' || v_name || '%'
     and exists (select 1 from public.poems p where p.poet_id = po.id)
   order by (replace(po.search_name, ' ', '') like v_name || '%') desc, n desc, po.name_am
   limit v_limit)
  union all
  (select 'category', c.id, c.slug, c.name_am, c.name_en,
     (select count(*) from public.poems p where p.category_id = c.id) as n
   from public.categories c
   where public.compact_amharic(concat_ws(' ', c.name_am, c.name_en)) like '%' || v_name || '%'
     and exists (select 1 from public.poems p where p.category_id = c.id)
   order by n desc, c.name_am
   limit v_limit);
end;
$$;

-- For moderators: published poems that open the same way or read almost the same.
create function public.find_similar_poems(p_body text, p_limit integer default 3)
returns table (id uuid, poem_number integer, slug text, title text, poet_name_am text,
  same_opening boolean, similarity real)
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
set pg_trgm.similarity_threshold = '0.5'
as $$
#variable_conflict use_column
declare
  v_body text := public.normalize_amharic(left(coalesce(p_body, ''), 20000));
  v_head text := left(replace(v_body, ' ', ''), 200);
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if char_length(v_head) < 8 then
    return;
  end if;
  return query
  select p.id, p.poem_number, p.slug, p.title, po.name_am,
    left(replace(p.search_body, ' ', ''), 200) = v_head,
    extensions.similarity(p.search_body, v_body)
  from public.poems p
  join public.poets po on po.id = p.poet_id
  where left(replace(p.search_body, ' ', ''), 200) = v_head
     or p.search_body % v_body
  order by 6 desc, 7 desc, p.poem_number
  limit greatest(1, least(coalesce(p_limit, 3), 10));
end;
$$;

revoke execute on function public.search_snippet(text, text, text[], text[]) from public;
revoke execute on function public.search_poems(text, integer, integer) from public;
revoke execute on function public.search_directory(text, integer) from public;
revoke execute on function public.find_similar_poems(text, integer) from public, anon;
grant execute on function public.search_snippet(text, text, text[], text[]) to anon, authenticated, service_role;
grant execute on function public.search_poems(text, integer, integer) to anon, authenticated, service_role;
grant execute on function public.search_directory(text, integer) to anon, authenticated, service_role;
grant execute on function public.find_similar_poems(text, integer) to authenticated;
