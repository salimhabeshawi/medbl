-- Security hardening migration (Section 3 & Section 4 — additive & idempotent)
-- Target: review at CHECKPOINT B before pushing to production (hnyuperzyvewzoorhexe).
--
-- Covers:
--   1. Revoke TRUNCATE, REFERENCES, TRIGGER from public/anon/authenticated on all public tables + default privileges
--   2. Lock down trigger/event-trigger/test functions (handle_new_user, rls_auto_enable, test_round_numeric)
--   3. Fix reports_insert_authenticated (deprecated auth.role() -> TO authenticated + auth.uid() = reported_by)
--   4. Pin search_path = public, pg_temp on unpinned functions
--   5. Escape LIKE wildcards (%, _, \) in get_poems_page and list_poets
--   6. Clamp p_limit on get_recommended_same_category and get_recommended_same_poet
--   7. Add CHECK constraints (length, non-blank, line count, control chars, tags, birth_year) — 0 offenders verified
--   8. Add BEFORE INSERT per-user cap triggers (max 10 pending submissions, 20 submissions/24h, 10 reports/24h)

-- 1. Table privileges (RLS does NOT protect TRUNCATE, REFERENCES, or TRIGGER)
revoke truncate, references, trigger on all tables in schema public from public, anon, authenticated;
alter default privileges in schema public revoke truncate, references, trigger on tables from public, anon, authenticated;
-- Ensure poems has no INSERT grant on fresh replays (matches live production state)
revoke insert on public.poems from public, anon, authenticated;

-- 2. Lock down internal/trigger/test functions
revoke all on function public.handle_new_user() from public, anon, authenticated;
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke all on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
  if to_regprocedure('public.test_round_numeric()') is not null then
    revoke all on function public.test_round_numeric() from public, anon, authenticated;
    alter function public.test_round_numeric() set search_path = public, pg_temp;
  end if;
end;
$$;

-- 3. Fix reports insert policy (was deprecated auth.role() with no ownership check)
drop policy if exists reports_insert_authenticated on public.reports;
create policy reports_insert_authenticated
  on public.reports
  for insert
  to authenticated
  with check ((select auth.uid()) = reported_by);

-- 4. Pin search_path & clamp limits on recommendation / adjacent RPCs
create or replace function public.get_adjacent_poems(p_poem_id uuid)
returns table (
  prev_id uuid,
  prev_number integer,
  prev_title text,
  next_id uuid,
  next_number integer,
  next_title text,
  total_poems integer
)
language sql
stable
set search_path = public, pg_temp
as $$
with current_poem as (
  select poem_number from public.poems where id = p_poem_id
),
prev as (
  select id, poem_number, title from public.poems
  where poem_number < (select poem_number from current_poem)
  order by poem_number desc limit 1
),
prev_wrap as (
  select id, poem_number, title from public.poems
  order by poem_number desc limit 1
),
next as (
  select id, poem_number, title from public.poems
  where poem_number > (select poem_number from current_poem)
  order by poem_number asc limit 1
),
next_wrap as (
  select id, poem_number, title from public.poems
  order by poem_number asc limit 1
)
select
  coalesce((select id from prev), (select id from prev_wrap)) as prev_id,
  coalesce((select poem_number from prev), (select poem_number from prev_wrap)) as prev_number,
  coalesce((select title from prev), (select title from prev_wrap)) as prev_title,
  coalesce((select id from next), (select id from next_wrap)) as next_id,
  coalesce((select poem_number from next), (select poem_number from next_wrap)) as next_number,
  coalesce((select title from next), (select title from next_wrap)) as next_title,
  (select count(*) from public.poems)::int as total_poems;
$$;

create or replace function public.get_recommended_same_category(
  p_poem_id uuid,
  p_limit integer default 3
)
returns setof public.poems
language sql
volatile
set search_path = public, pg_temp
as $$
select p.*
from public.poems p
where p.category_id = (select category_id from public.poems where id = p_poem_id)
  and p.id != p_poem_id
  and p.attribution_status != 'disputed'
  and (select category_id from public.poems where id = p_poem_id) is not null
order by random()
limit greatest(1, least(coalesce(p_limit, 3), 24));
$$;

create or replace function public.get_recommended_same_poet(
  p_poem_id uuid,
  p_limit integer default 3
)
returns setof public.poems
language sql
volatile
set search_path = public, pg_temp
as $$
select p.*
from public.poems p
where p.poet_id = (select poet_id from public.poems where id = p_poem_id)
  and p.id != p_poem_id
  and p.attribution_status != 'disputed'
order by random()
limit greatest(1, least(coalesce(p_limit, 3), 24));
$$;

-- 5. Escape LIKE wildcards (%, _, \) and harden search_path on listing RPCs
create or replace function public.get_poems_page(
  p_sort text default 'date_desc',
  p_limit integer default 12,
  p_offset integer default 0,
  p_query text default null,
  p_category_id uuid default null,
  p_tag text default null
)
returns table (
  id uuid,
  title text,
  body text,
  category_id uuid,
  category_name_am text,
  category_name_en text,
  tags text[],
  attribution_status attribution_status,
  poet_id uuid,
  poet_name_am text,
  poet_name_en text,
  poem_number integer,
  view_count integer,
  created_at timestamptz,
  like_count bigint,
  total_count bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with term as (
    select case
      when p_query is null or btrim(p_query) = '' then null
      else '%' || replace(replace(replace(btrim(p_query), E'\\', E'\\\\'), '%', E'\\%'), '_', E'\\_') || '%'
    end as pattern
  ),
  poem_likes as (
    select poem_id, count(*)::bigint as like_count
    from public.favorites
    group by poem_id
  )
  select
    p.id,
    p.title,
    p.body,
    p.category_id,
    c.name_am,
    c.name_en,
    p.tags,
    p.attribution_status,
    p.poet_id,
    po.name_am,
    po.name_en,
    p.poem_number,
    p.view_count,
    p.created_at,
    coalesce(pl.like_count, 0)::bigint,
    count(*) over()::bigint
  from public.poems p
  join public.poets po on po.id = p.poet_id
  left join public.categories c on c.id = p.category_id
  left join poem_likes pl on pl.poem_id = p.id
  cross join term
  where (p_category_id is null or p.category_id = p_category_id)
    and (p_tag is null or p.tags @> array[p_tag]::text[])
    and (
      term.pattern is null
      or p.title ilike term.pattern escape E'\\'
      or p.body ilike term.pattern escape E'\\'
      or coalesce(array_to_string(p.tags, ' '), '') ilike term.pattern escape E'\\'
      or po.name_am ilike term.pattern escape E'\\'
      or coalesce(po.name_en, '') ilike term.pattern escape E'\\'
      or coalesce(c.name_am, '') ilike term.pattern escape E'\\'
      or coalesce(c.name_en, '') ilike term.pattern escape E'\\'
    )
  order by
    case when p_sort = 'date_asc' then p.created_at end asc,
    case when p_sort in ('date_desc', '') then p.created_at end desc,
    case when p_sort = 'alphabetical' then lower(p.title) end asc,
    case when p_sort = 'likes_desc' then coalesce(pl.like_count, 0) end desc,
    case when p_sort = 'likes_asc' then coalesce(pl.like_count, 0) end asc,
    p.created_at desc,
    p.id
  limit greatest(1, least(coalesce(p_limit, 12), 100))
  offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function public.list_poets(
  p_sort text default 'name',
  p_query text default null,
  p_limit integer default 12,
  p_offset integer default 0
)
returns table (
  id uuid,
  name_am text,
  name_en text,
  verified boolean,
  poems_count bigint,
  likes_count bigint,
  avg_likes_per_poem numeric,
  total_count bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with term as (
    select case
      when p_query is null or btrim(p_query) = '' then null
      else '%' || replace(replace(replace(btrim(p_query), E'\\', E'\\\\'), '%', E'\\%'), '_', E'\\_') || '%'
    end as pattern
  ),
  poem_likes as (
    select poem_id, count(*)::bigint as likes_count
    from public.favorites
    group by poem_id
  ),
  poet_stats as (
    select
      po.id,
      po.name_am,
      po.name_en,
      po.verified,
      count(p.id)::bigint as poems_count,
      coalesce(sum(coalesce(pl.likes_count, 0)), 0)::bigint as likes_count
    from public.poets po
    left join public.poems p on p.poet_id = po.id
    left join poem_likes pl on pl.poem_id = p.id
    cross join term
    where (
      term.pattern is null
      or po.name_am ilike term.pattern escape E'\\'
      or coalesce(po.name_en, '') ilike term.pattern escape E'\\'
    )
    group by po.id, po.name_am, po.name_en, po.verified
  ),
  with_average as (
    select
      poet_stats.*,
      case when poems_count >= 2
        then round(likes_count::numeric / poems_count::numeric, 1)
      end as avg_likes_per_poem
    from poet_stats
  ),
  ordered as (
    select
      id,
      name_am,
      name_en,
      verified,
      poems_count,
      likes_count,
      avg_likes_per_poem,
      count(*) over()::bigint as total_count
    from with_average
    order by
      case when p_sort = 'poems_desc' then poems_count end desc,
      case when p_sort = 'poems_asc' then poems_count end asc,
      case when p_sort = 'likes_desc' then likes_count end desc,
      case when p_sort = 'likes_asc' then likes_count end asc,
      case when p_sort = 'avg_likes_desc' then avg_likes_per_poem end desc nulls last,
      case when p_sort = 'avg_likes_asc' then avg_likes_per_poem end asc nulls last,
      name_am,
      id
  )
  select *
  from ordered
  limit greatest(1, least(coalesce(p_limit, 12), 100))
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- 6. Validation helper for tags (Postgres CHECK constraints cannot contain subqueries)
create or replace function public.valid_tags(p_tags text[])
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_tag text;
begin
  if p_tags is null then
    return true;
  end if;
  if coalesce(array_length(p_tags, 1), 0) > 10 then
    return false;
  end if;
  foreach v_tag in array p_tags loop
    if v_tag is null
       or char_length(btrim(v_tag)) < 1
       or char_length(v_tag) > 40
       or v_tag ~ '[\x00-\x08\x0B\x0C\x0E-\x1F]' then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

-- 7. CHECK constraints (all 23 checks verified 0 offenders on live production)
do $$
begin
  -- poems
  if not exists (select 1 from pg_constraint where conname = 'poems_title_valid') then
    alter table public.poems add constraint poems_title_valid
      check (char_length(title) between 1 and 200 and btrim(title) <> '' and title !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poems_body_valid') then
    alter table public.poems add constraint poems_body_valid
      check (char_length(body) between 1 and 20000 and btrim(body) <> '' and array_length(string_to_array(body, E'\n'), 1) <= 400 and body !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poems_source_valid') then
    alter table public.poems add constraint poems_source_valid
      check (source is null or (char_length(source) <= 500 and source !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poems_tags_valid') then
    alter table public.poems add constraint poems_tags_valid
      check (public.valid_tags(tags));
  end if;

  -- poem_submissions
  if not exists (select 1 from pg_constraint where conname = 'poem_submissions_title_valid') then
    alter table public.poem_submissions add constraint poem_submissions_title_valid
      check (char_length(title) between 1 and 200 and btrim(title) <> '' and title !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poem_submissions_body_valid') then
    alter table public.poem_submissions add constraint poem_submissions_body_valid
      check (char_length(body) between 1 and 20000 and btrim(body) <> '' and array_length(string_to_array(body, E'\n'), 1) <= 400 and body !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poem_submissions_source_valid') then
    alter table public.poem_submissions add constraint poem_submissions_source_valid
      check (char_length(source) between 1 and 500 and btrim(source) <> '' and source !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poem_submissions_rejection_valid') then
    alter table public.poem_submissions add constraint poem_submissions_rejection_valid
      check (rejection_reason is null or (char_length(rejection_reason) <= 1000 and rejection_reason !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poem_submissions_tags_valid') then
    alter table public.poem_submissions add constraint poem_submissions_tags_valid
      check (public.valid_tags(tags));
  end if;

  -- poets
  if not exists (select 1 from pg_constraint where conname = 'poets_name_am_valid') then
    alter table public.poets add constraint poets_name_am_valid
      check (char_length(name_am) between 1 and 120 and btrim(name_am) <> '' and name_am !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poets_name_en_valid') then
    alter table public.poets add constraint poets_name_en_valid
      check (name_en is null or (char_length(name_en) <= 120 and name_en !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poets_bio_valid') then
    alter table public.poets add constraint poets_bio_valid
      check (bio is null or (char_length(bio) <= 2000 and bio !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'poets_birth_year_valid') then
    alter table public.poets add constraint poets_birth_year_valid
      check (birth_year is null or (birth_year >= 1000 and birth_year <= 2200));
  end if;

  -- reports
  if not exists (select 1 from pg_constraint where conname = 'reports_reason_valid') then
    alter table public.reports add constraint reports_reason_valid
      check (char_length(reason) between 1 and 1000 and btrim(reason) <> '' and reason !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]');
  end if;

  -- categories
  if not exists (select 1 from pg_constraint where conname = 'categories_name_en_valid') then
    alter table public.categories add constraint categories_name_en_valid
      check (char_length(name_en) between 1 and 60 and btrim(name_en) <> '' and name_en !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'categories_name_am_valid') then
    alter table public.categories add constraint categories_name_am_valid
      check (name_am is null or (char_length(name_am) <= 60 and name_am !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]'));
  end if;
end;
$$;

-- 8. BEFORE INSERT per-user caps (non-staff only)
create or replace function public.enforce_submission_caps()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_pending integer;
  v_recent integer;
begin
  if public.is_staff() then
    return new;
  end if;

  select count(*) into v_pending
  from public.poem_submissions
  where submitted_by = new.submitted_by and status = 'pending';

  if v_pending >= 10 then
    raise exception 'Pending submission limit reached (max 10).'
      using errcode = 'P0001';
  end if;

  select count(*) into v_recent
  from public.poem_submissions
  where submitted_by = new.submitted_by
    and created_at >= now() - interval '24 hours';

  if v_recent >= 20 then
    raise exception 'Daily submission limit reached (max 20 per 24 hours).'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_submission_caps() from public, anon, authenticated;

drop trigger if exists trg_enforce_submission_caps on public.poem_submissions;
create trigger trg_enforce_submission_caps
  before insert on public.poem_submissions
  for each row execute function public.enforce_submission_caps();

create or replace function public.enforce_report_caps()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_recent integer;
begin
  if public.is_staff() then
    return new;
  end if;

  select count(*) into v_recent
  from public.reports
  where reported_by = new.reported_by
    and created_at >= now() - interval '24 hours';

  if v_recent >= 10 then
    raise exception 'Daily report limit reached (max 10 per 24 hours).'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_report_caps() from public, anon, authenticated;

drop trigger if exists trg_enforce_report_caps on public.reports;
create trigger trg_enforce_report_caps
  before insert on public.reports
  for each row execute function public.enforce_report_caps();
