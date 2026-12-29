-- Finding poems that are sent, or already published, more than once.
--
-- Every text is cut into overlapping groups of three words, after normalize_amharic().
-- Each group is stored as a number. Two texts are compared by the groups they share,
-- in both directions, so a part is found wherever it begins and however its lines
-- are broken. Nothing is ever rejected by this: people decide.

-- 1. Groups of words
create function public.word_groups(p_text text)
returns integer[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  -- Materialized: otherwise the text is normalized again for every word.
  with words as materialized (
    select string_to_array(nullif(public.normalize_amharic(p_text), ''), ' ') as w
  )
  select case
    when w is null then '{}'::integer[]
    -- Too short for a group: only an identical text counts.
    when cardinality(w) < 3 then array[hashtext(array_to_string(w, ' '))]
    else (select array_agg(distinct hashtext(w[i] || ' ' || w[i + 1] || ' ' || w[i + 2]))
          from generate_series(1, cardinality(w) - 2) i)
  end
  from words;
$$;

create table public.poem_fingerprints (
  source text not null check (source in ('poem', 'submission', 'removed')),
  source_id uuid not null,
  groups integer[] not null,
  primary key (source, source_id)
);
create index poem_fingerprints_groups_idx on public.poem_fingerprints using gin (groups)
  -- New entries go straight into the index, so that a check never reads a waiting list.
  with (fastupdate = off);
alter table public.poem_fingerprints enable row level security;
revoke all on public.poem_fingerprints from public, anon, authenticated;

-- 2. Texts that share enough groups. new_share: how much of the given text is in the
--    other one. old_share: how much of the other one is in the given text.
create function public.matching_texts(p_groups integer[], p_sources text[])
returns table (source text, source_id uuid, new_share real, old_share real, kind text, percent integer)
language sql
stable
security definer
set search_path = public, pg_temp
-- The planner cannot guess how rare the groups are and would read every poem.
set enable_seqscan = off
as $$
  select m.source, m.source_id, m.new_share, m.old_share, m.kind,
    round(100 * case m.kind
      when 'same' then least(m.new_share, m.old_share)
      when 'part' then m.new_share
      when 'longer' then m.old_share
      else greatest(m.new_share, m.old_share)
    end)::integer
  from (
    select s.*, case
      when s.new_share >= 0.8 and s.old_share >= 0.8 then 'same'
      when s.new_share >= 0.8 then 'part'
      -- A poem of a few words is easily "contained" in a long one by chance.
      when s.old_share >= 0.8 and s.shared >= 3 then 'longer'
      when greatest(s.new_share, s.old_share) >= 0.3 and s.shared >= 4 then 'overlap'
    end as kind
    from (
      select f.source, f.source_id, c.shared,
        (c.shared::real / cardinality(p_groups))::real as new_share,
        (c.shared::real / cardinality(f.groups))::real as old_share
      from public.poem_fingerprints f
      cross join lateral (
        select count(*) as shared from unnest(f.groups) g join unnest(p_groups) h on h = g
      ) c
      where f.groups && p_groups and f.source = any (p_sources)
    ) s
  ) m
  where m.kind is not null;
$$;

-- 3. Pairs of published poems that look alike
create table public.repeat_pairs (
  poem_a uuid not null references public.poems (id) on delete cascade,
  poem_b uuid not null references public.poems (id) on delete cascade,
  share_a real not null,
  share_b real not null,
  -- Set when a moderator said that these are different poems.
  dismissed_at timestamptz,
  dismissed_by uuid references auth.users (id) on delete set null,
  primary key (poem_a, poem_b),
  check (poem_a < poem_b)
);
create index repeat_pairs_poem_b_idx on public.repeat_pairs (poem_b);
alter table public.repeat_pairs enable row level security;
revoke all on public.repeat_pairs from public, anon, authenticated;

create function public.refresh_repeat_pairs(p_poem_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_groups integer[];
begin
  select f.groups into v_groups from public.poem_fingerprints f where f.source = 'poem' and f.source_id = p_poem_id;
  delete from public.repeat_pairs where p_poem_id in (poem_a, poem_b) and dismissed_at is null;
  insert into public.repeat_pairs (poem_a, poem_b, share_a, share_b)
  select least(p_poem_id, m.source_id), greatest(p_poem_id, m.source_id),
    case when p_poem_id < m.source_id then m.new_share else m.old_share end,
    case when p_poem_id < m.source_id then m.old_share else m.new_share end
  from public.matching_texts(v_groups, '{poem}') m
  where m.source_id <> p_poem_id
    -- A leftover fingerprint must never stop a poem from being published.
    and exists (select 1 from public.poems p where p.id = m.source_id)
  on conflict (poem_a, poem_b) do update set share_a = excluded.share_a, share_b = excluded.share_b;
end;
$$;

-- 4. Keeping the fingerprints current
create function public.sync_fingerprint()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_source text := case tg_table_name when 'poems' then 'poem' when 'poem_submissions' then 'submission' else 'removed' end;
  v_body text;
begin
  if tg_op = 'DELETE' then
    delete from public.poem_fingerprints where source = v_source and source_id = old.id;
    return null;
  end if;
  if tg_op = 'UPDATE' and to_jsonb(old) ->> 'body' is not distinct from to_jsonb(new) ->> 'body' then
    return null;
  end if;
  v_body := case v_source
    when 'removed' then to_jsonb(new) -> 'snapshot' -> 'poem' ->> 'body'
    else to_jsonb(new) ->> 'body'
  end;
  insert into public.poem_fingerprints (source, source_id, groups)
  values (v_source, new.id, public.word_groups(v_body))
  on conflict (source, source_id) do update set groups = excluded.groups;
  if v_source = 'poem' then
    perform public.refresh_repeat_pairs(new.id);
  end if;
  return null;
end;
$$;
create trigger poems_sync_fingerprint after insert or update of body or delete on public.poems
  for each row execute function public.sync_fingerprint();
create trigger poem_submissions_sync_fingerprint after insert or update of body or delete on public.poem_submissions
  for each row execute function public.sync_fingerprint();
-- Not on update: the numbers stay when the text expires, so that a poem taken down
-- is recognised if it is sent again.
create trigger removed_poems_sync_fingerprint after insert or delete on public.removed_poems
  for each row execute function public.sync_fingerprint();

insert into public.poem_fingerprints (source, source_id, groups)
select 'poem', id, public.word_groups(body) from public.poems
union all
select 'submission', id, public.word_groups(body) from public.poem_submissions
union all
select 'removed', id, public.word_groups(snapshot -> 'poem' ->> 'body') from public.removed_poems where snapshot is not null;
do $do$
declare
  v_id uuid;
begin
  for v_id in select id from public.poems loop
    perform public.refresh_repeat_pairs(v_id);
  end loop;
end;
$do$;

-- 5. Which poem a submission repeats, or completed
alter table public.poem_submissions
  add column repeat_of_poem_id uuid references public.poems (id) on delete set null;
create index poem_submissions_repeat_of_idx on public.poem_submissions (repeat_of_poem_id)
  where repeat_of_poem_id is not null;
drop policy if exists poem_submissions_insert_own on public.poem_submissions;
create policy poem_submissions_insert_own
  on public.poem_submissions
  for insert
  to authenticated
  with check (
    (select auth.uid()) = submitted_by
    and status = 'pending'::public.request_status
    and reviewed_by is null
    and rejection_reason is null
    and published_poem_id is null
    and repeat_of_poem_id is null
    and not public.is_banned()
  );

drop policy if exists poem_submissions_update_own on public.poem_submissions;
create policy poem_submissions_update_own
  on public.poem_submissions
  for update
  to authenticated
  using ((select auth.uid()) = submitted_by and status = 'pending'::public.request_status and not public.is_banned())
  with check (
    (select auth.uid()) = submitted_by
    and status = 'pending'::public.request_status
    and reviewed_by is null
    and rejection_reason is null
    and published_poem_id is null
    and repeat_of_poem_id is null
    and not public.is_banned()
  );

-- Removing a poem takes these links along, and restoring brings them back.
create or replace function public.remove_poem(p_poem_id uuid, p_reason text, p_hide_title boolean default false)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_poem public.poems;
  v_poet public.poets;
  v_reason text := btrim(coalesce(p_reason, ''));
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  if char_length(v_reason) not between 1 and 500 then
    raise exception 'A reason of 1 to 500 characters is required.' using errcode = '22023';
  end if;

  -- The lock also keeps new favorites and reports out until the poem is gone.
  select * into v_poem from public.poems where id = p_poem_id for update;
  if not found then
    raise exception 'Poem not found.' using errcode = 'P0002';
  end if;
  select * into v_poet from public.poets where id = v_poem.poet_id;

  insert into public.removed_poems (
    id, poem_number, title, poet_name_am, poet_name_en, submission_id, submitted_by,
    reason, removed_by, snapshot
  ) values (
    v_poem.id,
    v_poem.poem_number,
    -- An untitled poem is listed by its first line, which is part of the text.
    case when coalesce(p_hide_title, false)
        or public.poem_display_title(v_poem.title, v_poem.body) <> v_poem.title
      then null else v_poem.title end,
    v_poet.name_am,
    v_poet.name_en,
    (select s.id from public.poem_submissions s where s.published_poem_id = v_poem.id limit 1),
    v_poem.submitted_by,
    v_reason,
    (select auth.uid()),
    jsonb_build_object(
      -- Search columns are derived: triggers write them again on restore.
      'poem', to_jsonb(v_poem) - '{search_title,search_body,search_compact,search_text,search_tsv,first_fidel}'::text[],
      'reports', (select coalesce(jsonb_agg(to_jsonb(r)), '[]') from public.reports r where r.poem_id = v_poem.id),
      'views', (select coalesce(jsonb_agg(to_jsonb(v)), '[]') from public.poem_view_daily v where v.poem_id = v_poem.id),
      'shares', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.poem_share_daily s where s.poem_id = v_poem.id),
      'repeats', (select coalesce(jsonb_agg(s.id), '[]') from public.poem_submissions s where s.repeat_of_poem_id = v_poem.id),
      'copies', (select coalesce(jsonb_agg(c.id), '[]') from public.poems c where c.canonical_poem_id = v_poem.id)
    )
  );
  insert into public.removed_favorites (user_id, poem_id, created_at)
  select f.user_id, f.poem_id, f.created_at from public.favorites f where f.poem_id = v_poem.id;

  delete from public.poems where id = v_poem.id;
end;
$$;

create or replace function public.restore_poem(p_poem_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_removed public.removed_poems;
  v_poem public.poems;
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  select * into v_removed from public.removed_poems where id = p_poem_id for update;
  if not found then
    raise exception 'Poem not found.' using errcode = 'P0002';
  end if;
  if v_removed.snapshot is null or v_removed.removed_at < now() - interval '30 days' then
    raise exception 'The time to restore this poem has passed.' using errcode = '22023';
  end if;

  v_poem := jsonb_populate_record(null::public.poems, v_removed.snapshot -> 'poem');
  -- People and categories may be gone since. The poem returns without them.
  v_poem.submitted_by := (select u.id from auth.users u where u.id = v_poem.submitted_by);
  v_poem.category_id := (select c.id from public.categories c where c.id = v_poem.category_id);
  v_poem.canonical_poem_id := (select p.id from public.poems p where p.id = v_poem.canonical_poem_id);
  insert into public.poems select v_poem.*;
  -- The insert trigger dates it to its creation.
  update public.poems set updated_at = v_poem.updated_at where id = v_poem.id;

  update public.poems set canonical_poem_id = v_poem.id
  where canonical_poem_id is null and id <> v_poem.id
    and id in (select value::uuid from jsonb_array_elements_text(v_removed.snapshot -> 'copies'));
  update public.poem_submissions set repeat_of_poem_id = v_poem.id
  where repeat_of_poem_id is null
    and id in (select value::uuid from jsonb_array_elements_text(coalesce(v_removed.snapshot -> 'repeats', '[]')));
  update public.poem_submissions set published_poem_id = v_poem.id where id = v_removed.submission_id;

  insert into public.favorites (user_id, poem_id, created_at)
  select f.user_id, f.poem_id, f.created_at from public.removed_favorites f where f.poem_id = v_poem.id;
  insert into public.poem_view_daily
  select * from jsonb_populate_recordset(null::public.poem_view_daily, v_removed.snapshot -> 'views');
  insert into public.poem_share_daily
  select * from jsonb_populate_recordset(null::public.poem_share_daily, v_removed.snapshot -> 'shares');

  perform set_config('medbl.restoring', 'on', true);
  insert into public.reports
  select (jsonb_populate_record(r, jsonb_build_object(
    'reported_by', (select u.id from auth.users u where u.id = r.reported_by),
    'resolved_by', (select u.id from auth.users u where u.id = r.resolved_by)
  ))).*
  from jsonb_populate_recordset(null::public.reports, v_removed.snapshot -> 'reports') r;
  perform set_config('medbl.restoring', 'off', true);

  delete from public.removed_poems where id = v_poem.id;
end;
$$;

create or replace function public.erase_removed_poem(p_poem_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  perform 1 from public.removed_poems where id = p_poem_id for update;
  if not found then
    raise exception 'Poem not found.' using errcode = 'P0002';
  end if;
  perform public.erase_poem_text(p_poem_id);
  -- Asked to forget it: nothing may recognise it any more. The nightly purge keeps this.
  delete from public.poem_fingerprints where source = 'removed' and source_id = p_poem_id;
end;
$$;

-- 6. For submitters: published poems only. Never says that something waits, was
--    rejected, or was removed.
create function public.check_repeats(p_body text)
returns table (poem_number integer, slug text, title text, poet_name_am text, kind text, percent integer)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
begin
  if (select auth.uid()) is null then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  return query
    select p.poem_number, p.slug, public.poem_display_title(p.title, p.body), po.name_am, m.kind, m.percent
    from public.matching_texts(public.word_groups(left(p_body, 20000)), '{poem}') m
    join public.poems p on p.id = m.source_id
    join public.poets po on po.id = p.poet_id
    order by m.percent desc, p.poem_number
    limit 3;
end;
$$;

-- 7. For moderators
drop function public.find_similar_poems(text, integer);

create function public.find_repeats(p_submission_id uuid, p_limit integer default 6)
returns table (
  source text, id uuid, kind text, percent integer, poem_number integer, slug text, title text,
  poet_name_am text, disputed boolean, reason text, happened_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
-- See matching_texts().
set enable_seqscan = off
as $$
#variable_conflict use_column
declare
  v_body text;
  v_norm text;
  v_groups integer[];
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  select s.body into v_body from public.poem_submissions s where s.id = p_submission_id;
  if v_body is null then
    return;
  end if;
  v_norm := public.normalize_amharic(v_body);
  v_groups := public.word_groups(v_body);
  return query
    with matches as (
      select m.source, m.source_id, m.kind, m.percent
      from public.matching_texts(v_groups, '{poem,submission,removed}') m
      where not (m.source = 'submission' and m.source_id = p_submission_id)
    ),
    -- Many small spelling differences break most groups, but not the letters. Comparing
    -- letters is slow, so only the poems that share the most groups are tried.
    candidates as (
      select f.source_id
      from public.poem_fingerprints f
      cross join lateral (
        select count(*) as shared from unnest(f.groups) g join unnest(v_groups) h on h = g
      ) c
      where f.groups && v_groups and f.source = 'poem'
        and not exists (select 1 from matches m where m.source = 'poem' and m.source_id = f.source_id)
      order by c.shared desc, f.source_id
      limit 5
    ),
    spelled as (
      select 'poem'::text as source, x.source_id, 'similar'::text as kind, round(100 * x.alike)::integer as percent
      from (
        select k.source_id, extensions.similarity(p.search_body, v_norm) as alike
        from candidates k join public.poems p on p.id = k.source_id
      ) x
      where x.alike >= 0.5
    ),
    found as (select * from matches union all select * from spelled)
    select f.source, f.source_id, f.kind, f.percent,
      coalesce(p.poem_number, r.poem_number), p.slug,
      case f.source when 'poem' then public.poem_display_title(p.title, p.body)
        when 'removed' then r.title else s.title end,
      case f.source when 'removed' then r.poet_name_am
        else coalesce(po.name_am, spo.name_am, s.proposed_poet_name_am) end,
      coalesce(p.attribution_status = 'disputed', false),
      case f.source when 'removed' then r.reason when 'submission' then s.rejection_reason end,
      coalesce(p.created_at, r.removed_at, s.reviewed_at, s.created_at)
    from found f
    left join public.poems p on f.source = 'poem' and p.id = f.source_id
    left join public.poets po on po.id = p.poet_id
    left join public.removed_poems r on f.source = 'removed' and r.id = f.source_id
    left join public.poem_submissions s on f.source = 'submission' and s.id = f.source_id
    left join public.poets spo on spo.id = s.poet_id
    -- An approved submission is the poem itself.
    where f.source <> 'submission' or s.status <> 'approved'
    order by (f.source = 'removed') desc, (f.source = 'poem') desc, f.percent desc, 11 desc
    limit greatest(1, least(coalesce(p_limit, 6), 20));
end;
$$;

-- Waiting submissions that look like a published, removed, or other waiting poem.
-- One that was rejected before is not a repeat: people may correct and send again.
create function public.repeats_in_queue()
returns table (id uuid)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  return query
    select s.id
    from public.poem_submissions s
    join public.poem_fingerprints f on f.source = 'submission' and f.source_id = s.id
    where s.status = 'pending' and exists (
      select 1 from public.matching_texts(f.groups, '{poem,submission,removed}') m
      left join public.poem_submissions o on m.source = 'submission' and o.id = m.source_id
      where m.source <> 'submission' or (o.id <> s.id and o.status = 'pending')
    )
    order by s.created_at, s.id;
end;
$$;

-- Both texts, line by line, with the lines they share.
create function public.compare_with(p_body text, p_source text, p_id uuid)
returns table (side text, line_number integer, line text, shared boolean)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_other text;
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  v_other := case p_source
    when 'poem' then (select p.body from public.poems p where p.id = p_id)
    when 'submission' then (select s.body from public.poem_submissions s where s.id = p_id)
    when 'removed' then (select r.snapshot -> 'poem' ->> 'body' from public.removed_poems r where r.id = p_id)
  end;
  if v_other is null then
    raise exception 'Text not found.' using errcode = 'P0002';
  end if;
  return query
    with texts(side, body, other_groups, other_compact) as (
      values ('new', left(p_body, 20000), public.word_groups(v_other), public.compact_amharic(v_other)),
             ('old', v_other, public.word_groups(p_body), public.compact_amharic(p_body))
    )
    select t.side, l.n::integer, l.line,
      case
        when c.compact = '' then false
        when strpos(t.other_compact, c.compact) > 0 then char_length(c.compact) >= 4
        else coalesce((select avg((g = any (t.other_groups))::integer) >= 0.5
          from unnest(public.word_groups(l.line)) g), false)
      end
    from texts t
    cross join lateral regexp_split_to_table(t.body, E'\r?\n') with ordinality l(line, n)
    cross join lateral (select public.compact_amharic(l.line) as compact) c
    order by t.side, l.n;
end;
$$;

create function public.reject_as_repeat(p_submission_id uuid, p_poem_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.poems where id = p_poem_id) then
    raise exception 'Poem not found.' using errcode = '23503';
  end if;
  -- The app shows this reason in the reader's language, with a link to the poem.
  update public.poem_submissions
  set status = 'rejected', rejection_reason = 'repeat', reviewed_by = (select auth.uid()),
      repeat_of_poem_id = p_poem_id
  where id = p_submission_id and status = 'pending';
  if not found then
    raise exception 'Submission is not pending.' using errcode = 'P0002';
  end if;
end;
$$;

-- The submission has the whole poem and Medbl only a part: the published poem gets the
-- longer text. Number, address, likes, and reads stay. The audit log keeps the old text.
create function public.complete_poem(p_submission_id uuid, p_poem_id uuid, p_body text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status public.attribution_status;
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  select attribution_status into v_status from public.poems where id = p_poem_id for update;
  if not found then
    raise exception 'Poem not found.' using errcode = '23503';
  end if;
  if v_status = 'disputed' then
    raise exception 'The poem is disputed.' using errcode = '22023';
  end if;
  update public.poem_submissions
  set status = 'approved', reviewed_by = (select auth.uid()), repeat_of_poem_id = p_poem_id
  where id = p_submission_id and status = 'pending';
  if not found then
    raise exception 'Submission is not pending.' using errcode = 'P0002';
  end if;
  update public.poems set body = p_body where id = p_poem_id;
end;
$$;

-- "These are different poems." Remembered, so the pair is not shown again.
create function public.dismiss_repeats(p_poem_id uuid, p_other_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  update public.repeat_pairs
  set dismissed_at = now(), dismissed_by = (select auth.uid())
  where dismissed_at is null
    and ((poem_a = p_poem_id and poem_b = any (p_other_ids)) or (poem_b = p_poem_id and poem_a = any (p_other_ids)));
end;
$$;

-- Published pairs that wait for a decision. "older" was published first.
create function public.list_repeat_pairs(p_limit integer default 20, p_offset integer default 0)
returns table (older jsonb, newer jsonb, kind text, percent integer, total_count bigint)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  return query
    with waiting as (
      select x.*, a.poem_number < b.poem_number as a_older
      from public.repeat_pairs x
      join public.poems a on a.id = x.poem_a
      join public.poems b on b.id = x.poem_b
      where x.dismissed_at is null
        -- Already marked as copies of each other, or of the same poem.
        and coalesce(a.canonical_poem_id, a.id) <> coalesce(b.canonical_poem_id, b.id)
    ),
    ordered as (
      select case when a_older then poem_a else poem_b end as older_id,
        case when a_older then poem_b else poem_a end as newer_id,
        case when a_older then share_a else share_b end as older_share,
        case when a_older then share_b else share_a end as newer_share
      from waiting
    )
    select public.repeat_card(o.older_id), public.repeat_card(o.newer_id),
      case
        when o.older_share >= 0.8 and o.newer_share >= 0.8 then 'same'
        when o.newer_share >= 0.8 then 'part'
        when o.older_share >= 0.8 then 'longer'
        else 'overlap'
      end,
      round(100 * case
        when o.older_share >= 0.8 and o.newer_share >= 0.8 then least(o.older_share, o.newer_share)
        else greatest(o.older_share, o.newer_share)
      end)::integer,
      count(*) over ()
    from ordered o
    order by greatest(o.older_share, o.newer_share) desc, o.older_id, o.newer_id
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    offset greatest(0, coalesce(p_offset, 0));
end;
$$;

create function public.repeat_card(p_poem_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object('id', p.id, 'number', p.poem_number, 'slug', p.slug,
    'title', public.poem_display_title(p.title, p.body), 'poet', po.name_am,
    'views', p.view_count, 'likes', (select count(*) from public.favorites f where f.poem_id = p.id))
  from public.poems p join public.poets po on po.id = p.poet_id
  where p.id = p_poem_id;
$$;

-- What the overview announces. No rows for anyone else, like
-- get_moderation_pending_counts().
create function public.count_repeats()
returns table (waiting bigint, published bigint)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select (select count(*) from public.repeats_in_queue()),
    coalesce((select total_count from public.list_repeat_pairs(1)), 0)
  where public.is_staff();
$$;

-- 8. Who may call what
revoke execute on function
  public.word_groups(text),
  public.matching_texts(integer[], text[]),
  public.refresh_repeat_pairs(uuid),
  public.sync_fingerprint(),
  public.repeat_card(uuid),
  public.check_repeats(text),
  public.find_repeats(uuid, integer),
  public.repeats_in_queue(),
  public.compare_with(text, text, uuid),
  public.reject_as_repeat(uuid, uuid),
  public.complete_poem(uuid, uuid, text),
  public.dismiss_repeats(uuid, uuid[]),
  public.list_repeat_pairs(integer, integer),
  public.count_repeats()
from public, anon, authenticated;
grant execute on function
  public.check_repeats(text),
  public.find_repeats(uuid, integer),
  public.repeats_in_queue(),
  public.compare_with(text, text, uuid),
  public.reject_as_repeat(uuid, uuid),
  public.complete_poem(uuid, uuid, text),
  public.dismiss_repeats(uuid, uuid[]),
  public.list_repeat_pairs(integer, integer),
  public.count_repeats()
to authenticated;
