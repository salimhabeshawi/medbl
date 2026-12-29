-- What moderators were missing: closing a false report, correcting a published
-- poem, looking after poets, and an audit log that says who did what.

-- 1. A poet who was verified and then changed their name
alter table public.poets add column reverify_since timestamptz;
comment on column public.poets.reverify_since is
  'Set when a verified poet changed their name. The star waits for a moderator.';
create index poets_reverify_since_idx on public.poets (reverify_since) where reverify_since is not null;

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
  v_poet public.poets;
  v_poet_id uuid;
  v_renamed boolean;
begin
  if v_user is null then
    raise exception 'Not authorized: you must be logged in';
  end if;
  -- Name and biography are public, so a ban covers them.
  if public.is_banned() then
    raise exception 'This account is banned.' using errcode = '42501';
  end if;
  if p_name_am is null or btrim(p_name_am) = '' then
    raise exception 'Amharic name is required';
  end if;

  -- Self-heal a missing profile row, then lock it so two quick saves cannot
  -- both create a poet.
  insert into public.profiles (id) values (v_user) on conflict (id) do nothing;
  perform 1 from public.profiles where id = v_user for update;

  select po.* into v_poet
  from public.profiles pr
  join public.poets po on po.id = pr.poet_id
  where pr.id = v_user and po.created_by = v_user;

  if v_poet.id is null then
    insert into public.poets (name_am, name_en, bio, birth_year, verified, created_by)
    values (btrim(p_name_am), p_name_en, p_bio, p_birth_year, false, v_user)
    returning id into v_poet_id;

    update public.profiles set poet_id = v_poet_id where id = v_user;
    return v_poet_id;
  end if;

  -- The star vouches for a name. A new name has to be checked again.
  v_renamed := v_poet.verified
    and (btrim(p_name_am), p_name_en) is distinct from (v_poet.name_am, v_poet.name_en);
  update public.poets
  set name_am = btrim(p_name_am),
      name_en = p_name_en,
      bio = p_bio,
      birth_year = p_birth_year,
      verified = verified and not v_renamed,
      reverify_since = case when v_renamed then now() else reverify_since end
  where id = v_poet.id;
  return v_poet.id;
end;
$$;

-- 2. Reports
create function public.resolve_report(p_report_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_report public.reports;
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  select * into v_report from public.reports where id = p_report_id for update;
  if not found or v_report.status <> 'open' then
    raise exception 'Report not found.' using errcode = 'P0002';
  end if;
  -- A disputed poem must be republished or removed, not left disputed for good.
  if exists (select 1 from public.poems where id = v_report.poem_id and attribution_status = 'disputed') then
    raise exception 'The poem is disputed.' using errcode = '22023';
  end if;
  update public.reports set status = 'resolved', resolved_by = (select auth.uid()) where id = p_report_id;
end;
$$;

-- Ends the dispute: the former tag comes back and every open report is closed.
create function public.republish_poem(p_poem_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_former public.attribution_status;
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  perform 1 from public.poems where id = p_poem_id and attribution_status = 'disputed' for update;
  if not found then
    raise exception 'Disputed poem not found.' using errcode = 'P0002';
  end if;
  select r.former_attribution_status into v_former
  from public.reports r
  where r.poem_id = p_poem_id and r.former_attribution_status is not null
  order by (r.status = 'open') desc, r.created_at desc
  limit 1;
  update public.poems set attribution_status = coalesce(v_former, 'community') where id = p_poem_id;
  update public.reports set status = 'resolved', resolved_by = (select auth.uid())
  where poem_id = p_poem_id and status = 'open';
end;
$$;

-- 3. Correcting a published poem. Its number and address stay.
create function public.update_published_poem(
  p_poem_id uuid,
  p_title text,
  p_body text,
  p_category_id uuid,
  p_tags text[],
  p_source text,
  p_poet_id uuid,
  p_attribution_status public.attribution_status
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_current public.attribution_status;
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  select attribution_status into v_current from public.poems where id = p_poem_id for update;
  if not found then
    raise exception 'Poem not found.' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.poets where id = p_poet_id) then
    raise exception 'Poet not found.' using errcode = '23503';
  end if;
  update public.poems
  set title = p_title,
      body = p_body,
      category_id = p_category_id,
      tags = p_tags,
      source = p_source,
      poet_id = p_poet_id,
      -- A dispute starts and ends with the reports, never here.
      attribution_status = case
        when v_current = 'disputed' or p_attribution_status = 'disputed' then v_current
        else p_attribution_status
      end
  where id = p_poem_id;
end;
$$;

-- 4. Poets
create function public.is_folk_poet(p_poet_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.poets where id = p_poet_id and name_en = 'Folk poetry');
$$;

create function public.list_poets_for_staff(
  p_query text default null,
  p_filter text default 'all',
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid, slug text, name_am text, name_en text, bio text, birth_year integer,
  verified boolean, reverify_since timestamptz, is_member boolean, is_folk boolean,
  poem_count bigint, total_count bigint
)
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
#variable_conflict use_column
declare
  v_search boolean := btrim(coalesce(p_query, '')) <> '';
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  return query
    with found as (
      select s.id, s.score from public.search_poets(p_query, 200) s where v_search
    )
    select po.id, po.slug, po.name_am, po.name_en, po.bio, po.birth_year, po.verified, po.reverify_since,
      exists (select 1 from public.profiles pr where pr.poet_id = po.id),
      coalesce(po.name_en = 'Folk poetry', false),
      (select count(*) from public.poems p where p.poet_id = po.id),
      count(*) over ()
    from public.poets po
    left join found f on f.id = po.id
    where (not v_search or f.id is not null)
      and case p_filter
        when 'paused' then po.reverify_since is not null
        when 'verified' then po.verified
        when 'unverified' then not po.verified
        else true
      end
    order by f.score desc nulls last, (po.reverify_since is not null) desc, po.search_name, po.id
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    offset greatest(0, coalesce(p_offset, 0));
end;
$$;

create function public.update_poet(
  p_poet_id uuid, p_name_am text, p_name_en text, p_birth_year integer, p_bio text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  -- The submit form finds this record by its English name.
  if public.is_folk_poet(p_poet_id) then
    raise exception 'Folk poetry cannot be changed.' using errcode = '22023';
  end if;
  update public.poets
  set name_am = btrim(p_name_am), name_en = nullif(btrim(p_name_en), ''),
      birth_year = p_birth_year, bio = nullif(btrim(p_bio), '')
  where id = p_poet_id;
  if not found then
    raise exception 'Poet not found.' using errcode = 'P0002';
  end if;
end;
$$;

create function public.set_poet_verified(p_poet_id uuid, p_verified boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  update public.poets
  set verified = coalesce(p_verified, false), reverify_since = null
  where id = p_poet_id;
  if not found then
    raise exception 'Poet not found.' using errcode = 'P0002';
  end if;
end;
$$;

-- Two records of the same poet become one. The old address leads to the kept one.
create function public.merge_poets(p_keep_id uuid, p_duplicate_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_keep public.poets;
  v_duplicate public.poets;
  v_keep_member uuid;
  v_duplicate_member uuid;
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  if p_keep_id = p_duplicate_id or public.is_folk_poet(p_keep_id) or public.is_folk_poet(p_duplicate_id) then
    raise exception 'These poets cannot be joined.' using errcode = '22023';
  end if;
  -- Always in the same order, so two moderators cannot block each other.
  perform 1 from public.poets where id in (p_keep_id, p_duplicate_id) order by id for update;
  select * into v_keep from public.poets where id = p_keep_id;
  select * into v_duplicate from public.poets where id = p_duplicate_id;
  if v_keep.id is null or v_duplicate.id is null then
    raise exception 'Poet not found.' using errcode = 'P0002';
  end if;
  select id into v_keep_member from public.profiles where poet_id = p_keep_id;
  select id into v_duplicate_member from public.profiles where poet_id = p_duplicate_id;
  if v_keep_member is not null and v_duplicate_member is not null then
    raise exception 'Both poets belong to a member.' using errcode = '23505';
  end if;

  update public.poems set poet_id = p_keep_id where poet_id = p_duplicate_id;
  update public.poem_submissions set poet_id = p_keep_id where poet_id = p_duplicate_id;
  -- A removed poem of the duplicate can still be restored.
  update public.removed_poems
  set snapshot = jsonb_set(snapshot, '{poem,poet_id}', to_jsonb(p_keep_id))
  where snapshot -> 'poem' ->> 'poet_id' = p_duplicate_id::text;
  if v_duplicate_member is not null then
    update public.profiles set poet_id = p_keep_id where id = v_duplicate_member;
  end if;
  update public.poets
  set name_en = coalesce(name_en, v_duplicate.name_en),
      bio = coalesce(bio, v_duplicate.bio),
      birth_year = coalesce(birth_year, v_duplicate.birth_year),
      -- Members can only edit a record they own.
      created_by = coalesce(v_duplicate_member, created_by)
  where id = p_keep_id;

  update public.slug_redirects set target_id = p_keep_id where kind = 'poet' and target_id = p_duplicate_id;
  delete from public.poets where id = p_duplicate_id;
  insert into public.slug_redirects (kind, old_slug, target_id) values ('poet', v_duplicate.slug, p_keep_id)
  on conflict (kind, old_slug) do update set target_id = excluded.target_id;
end;
$$;

-- 5. Bans. Waiting poems of a banned member leave the queue. The app shows this
--    reason in the reader's language (lib/removal.ts).
create or replace function public.ban_member(p_user_id uuid, p_reason text, p_remove_poems boolean default false)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.ban_user(p_user_id, p_reason);
  update public.poem_submissions
  set status = 'rejected', rejection_reason = 'account-banned', reviewed_by = (select auth.uid())
  where submitted_by = p_user_id and status = 'pending';
  if not coalesce(p_remove_poems, false) then
    return 0;
  end if;
  return public.remove_member_poems(p_user_id, p_reason);
end;
$$;

create function public.remove_member_poems(p_user_id uuid, p_reason text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ids uuid[];
  v_id uuid;
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and banned_at is not null) then
    raise exception 'Banned member not found.' using errcode = 'P0002';
  end if;
  select coalesce(array_agg(id), '{}'::uuid[]) into v_ids from public.poems where submitted_by = p_user_id;
  foreach v_id in array v_ids loop
    perform public.remove_poem(v_id, p_reason);
  end loop;
  update public.removed_poems set removed_with_ban = true where id = any (v_ids);
  return cardinality(v_ids);
end;
$$;

-- 6. Who did what. Names only, never emails.
create function public.list_audit_log(p_limit integer default 50, p_offset integer default 0)
returns table (
  id uuid, occurred_at timestamptz, actor_name text, actor_role public.user_role, table_name text,
  operation text, changed_columns text[], subject text, total_count bigint
)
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
    with page as (
      select a.*, count(*) over () as total
      from public.audit_log a
      order by a.occurred_at desc, a.id
      limit greatest(1, least(coalesce(p_limit, 50), 100))
      offset greatest(0, coalesce(p_offset, 0))
    )
    select a.id, a.occurred_at, actor_poet.name_am, actor.role, a.table_name, a.operation, a.changed_columns,
      case a.table_name
        when 'poets' then r.record ->> 'name_am'
        when 'categories' then r.record ->> 'name_am'
        when 'reports' then coalesce(
          (select p.title from public.poems p where p.id::text = r.record ->> 'poem_id'),
          (select x.title from public.removed_poems x where x.id::text = r.record ->> 'poem_id'))
        when 'profiles' then (
          select po.name_am from public.profiles pr join public.poets po on po.id = pr.poet_id
          where pr.id::text = a.row_id)
        else r.record ->> 'title'
      end,
      a.total
    from page a
    cross join lateral (select coalesce(a.new_row, a.old_row) as record) r
    left join public.profiles actor on actor.id = a.actor_id
    left join public.poets actor_poet on actor_poet.id = actor.poet_id
    order by a.occurred_at desc, a.id;
end;
$$;

-- 7. Tags typed with a # were stored with it and matched nothing.
create function public.clean_tags(p_tags text[])
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array_agg(t.tag order by t.place)
  from (
    select ltrim(x.tag, '#') as tag, min(x.place) as place
    from unnest(p_tags) with ordinality as x(tag, place)
    group by 1
  ) t
  where t.tag <> '';
$$;
alter table public.poems disable trigger trg_audit_poems;
alter table public.poem_submissions disable trigger trg_audit_poem_submissions;
update public.poems set tags = public.clean_tags(tags) where array_to_string(tags, ' ') ~ '(^| )#';
update public.poem_submissions set tags = public.clean_tags(tags) where array_to_string(tags, ' ') ~ '(^| )#';
alter table public.poems enable trigger trg_audit_poems;
alter table public.poem_submissions enable trigger trg_audit_poem_submissions;
drop function public.clean_tags(text[]);

-- 8. Who may call what
revoke execute on function
  public.is_folk_poet(uuid),
  public.resolve_report(uuid),
  public.republish_poem(uuid),
  public.update_published_poem(uuid, text, text, uuid, text[], text, uuid, public.attribution_status),
  public.list_poets_for_staff(text, text, integer, integer),
  public.update_poet(uuid, text, text, integer, text),
  public.set_poet_verified(uuid, boolean),
  public.merge_poets(uuid, uuid),
  public.remove_member_poems(uuid, text),
  public.list_audit_log(integer, integer)
from public, anon, authenticated;
grant execute on function
  public.resolve_report(uuid),
  public.republish_poem(uuid),
  public.update_published_poem(uuid, text, text, uuid, text[], text, uuid, public.attribution_status),
  public.list_poets_for_staff(text, text, integer, integer),
  public.update_poet(uuid, text, text, integer, text),
  public.set_poet_verified(uuid, boolean),
  public.merge_poets(uuid, uuid),
  public.remove_member_poems(uuid, text),
  public.list_audit_log(integer, integer)
to authenticated;
