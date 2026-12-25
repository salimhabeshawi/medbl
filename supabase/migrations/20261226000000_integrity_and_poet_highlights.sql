-- Integrity fixes found in a full audit, plus the figures shown on poet cards.
-- Additive: no table changes, and the deployed app keeps working with it.

-- 1. Saving your own poet details could overwrite someone else's record.
--    approve_poem_submission() stores the SUBMITTER in poets.created_by when it
--    creates a proposed poet, and this function used to update the caller's
--    oldest created_by row. A reader who had once proposed a poet and later
--    filled in /profile replaced that poet's name and biography with their own.
--    Only the record already linked on profiles.poet_id is ever updated now.
create or replace function public.upsert_my_poet_profile(
  p_name_am text,
  p_name_en text default null,
  p_birth_year int default null,
  p_bio text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_poet_id uuid;
begin
  if v_user is null then
    raise exception 'Not authorized: you must be logged in';
  end if;
  if p_name_am is null or btrim(p_name_am) = '' then
    raise exception 'Amharic name is required';
  end if;

  -- Self-heal a missing profile row, then lock it so two quick saves cannot
  -- both create a poet.
  insert into public.profiles (id) values (v_user) on conflict (id) do nothing;
  perform 1 from public.profiles where id = v_user for update;

  select po.id into v_poet_id
  from public.profiles pr
  join public.poets po on po.id = pr.poet_id
  where pr.id = v_user and po.created_by = v_user;

  if v_poet_id is null then
    insert into public.poets (name_am, name_en, bio, birth_year, verified, created_by)
    values (btrim(p_name_am), p_name_en, p_bio, p_birth_year, false, v_user)
    returning id into v_poet_id;

    update public.profiles set poet_id = v_poet_id where id = v_user;
  else
    update public.poets
    set name_am = btrim(p_name_am),
        name_en = p_name_en,
        bio = p_bio,
        birth_year = p_birth_year
    where id = v_poet_id;
  end if;

  return v_poet_id;
end;
$$;

-- 2. The poet link is written only by the function above. A direct API call
--    could point it at any poet and claim that poet's work as "my own poem".
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    and poet_id is not distinct from (select p.poet_id from public.profiles p where p.id = (select auth.uid()))
    and banned_at is not distinct from (select p.banned_at from public.profiles p where p.id = (select auth.uid()))
    and banned_reason is not distinct from (select p.banned_reason from public.profiles p where p.id = (select auth.uid()))
  );

-- 3. Members cannot write review results: a direct API call could insert a
--    submission already marked approved, or a report that chooses which tag a
--    disputed poem gets back.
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
    and not public.is_banned()
  );

drop policy if exists reports_insert_authenticated on public.reports;
create policy reports_insert_authenticated
  on public.reports
  for insert
  to authenticated
  with check (
    (select auth.uid()) = reported_by
    and status = 'open'::public.report_status
    and resolved_by is null
    and former_attribution_status is null
    and not public.is_banned()
  );

-- 4. Two moderators approving the same submission at the same moment both saw
--    it as pending and published the poem twice. The row is now locked.
create or replace function public.approve_poem_submission(
  p_submission_id uuid,
  p_attribution_status public.attribution_status default 'community',
  p_poet_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_sub public.poem_submissions;
  v_resolved_poet_id uuid;
  v_poem_id uuid;
begin
  if not public.is_staff() then
    raise exception 'Not authorized: moderator or admin required';
  end if;

  select * into v_sub
  from public.poem_submissions
  where id = p_submission_id
  for update;

  if v_sub is null then
    raise exception 'Submission not found';
  end if;
  if v_sub.status <> 'pending' then
    raise exception 'Submission is not pending';
  end if;

  if p_poet_id is not null then
    if not exists (select 1 from public.poets where id = p_poet_id) then
      raise exception 'Poet not found';
    end if;
    v_resolved_poet_id := p_poet_id;
  elsif v_sub.proposed_poet_name_am is not null then
    insert into public.poets (
      name_am, name_en, bio, verified, created_by
    )
    values (
      v_sub.proposed_poet_name_am,
      v_sub.proposed_poet_name_en,
      v_sub.proposed_poet_bio,
      false,
      v_sub.submitted_by
    )
    returning id into v_resolved_poet_id;
  else
    v_resolved_poet_id := v_sub.poet_id;
  end if;

  if v_resolved_poet_id is null then
    raise exception 'No poet could be resolved for this submission';
  end if;

  insert into public.poems (
    poet_id, title, body, category_id, tags, attribution_status, source, submitted_by
  )
  values (
    v_resolved_poet_id, v_sub.title, v_sub.body, v_sub.category_id, v_sub.tags,
    p_attribution_status, v_sub.source, v_sub.submitted_by
  )
  returning id into v_poem_id;

  update public.poem_submissions
  set status = 'approved',
      reviewed_by = auth.uid(),
      published_poem_id = v_poem_id
  where id = p_submission_id;

  return v_poem_id;
end;
$$;

-- 5. What a poet card shows: total reads and the poem readers love most.
--    Disputed poems count towards reads, as they do in every other poet figure,
--    but are never picked as the highlight.
create or replace function public.get_poet_highlights(p_poet_ids uuid[])
returns table (
  poet_id uuid,
  views_count bigint,
  top_poem_title text,
  top_poem_likes bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with requested as (
    select distinct r.id
    from unnest(p_poet_ids[1:100]) as r(id)
  ),
  poem_stats as (
    select p.poet_id, p.title, p.view_count, p.attribution_status, p.poem_number,
           (select count(*) from public.favorites f where f.poem_id = p.id) as likes
    from public.poems p
    join requested r on r.id = p.poet_id
  ),
  totals as (
    select s.poet_id, sum(s.view_count)::bigint as views_count
    from poem_stats s
    group by s.poet_id
  ),
  top as (
    select distinct on (s.poet_id) s.poet_id, s.title, s.likes
    from poem_stats s
    where s.attribution_status <> 'disputed'
      and (s.likes > 0 or s.view_count > 0)
    order by s.poet_id, s.likes desc, s.view_count desc, s.poem_number
  )
  select t.poet_id, t.views_count, top.title, top.likes
  from totals t
  left join top on top.poet_id = t.poet_id;
$$;
revoke all on function public.get_poet_highlights(uuid[]) from public;
grant execute on function public.get_poet_highlights(uuid[]) to anon, authenticated;

-- 6. "Most read" sorting for /poets. Same signature and columns as before.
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
      coalesce(sum(coalesce(pl.likes_count, 0)), 0)::bigint as likes_count,
      coalesce(sum(p.view_count), 0)::bigint as views_count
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
      case when p_sort = 'views_desc' then views_count end desc,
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
