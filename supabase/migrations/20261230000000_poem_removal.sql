-- Taking a poem down without losing track of it.
--
-- A removed poem leaves public.poems, so no list, search, sitemap, or share
-- image can show it. It is kept in removed_poems, which only the functions below
-- can reach:
--   * for 30 days with its text, so that a moderator can restore it as it was;
--   * after that only as a notice (title and poet) for people who had liked it.

-- 1. Where removed poems and their favorites go
create table public.removed_poems (
  id uuid primary key,
  poem_number integer not null unique,
  -- Null when the poem had no title or a moderator hid it. Never the first line:
  -- that is part of the text.
  title text,
  poet_name_am text,
  poet_name_en text,
  submission_id uuid references public.poem_submissions (id) on delete set null,
  submitted_by uuid references auth.users (id) on delete set null,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  removed_by uuid references auth.users (id) on delete set null,
  removed_at timestamptz not null default now(),
  removed_with_ban boolean not null default false,
  -- Everything needed to restore it. Null once the text has been erased.
  snapshot jsonb
);
create index removed_poems_removed_at_idx on public.removed_poems (removed_at desc);
create index removed_poems_submitted_by_idx on public.removed_poems (submitted_by);
create index removed_poems_submission_id_idx on public.removed_poems (submission_id);

create table public.removed_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  poem_id uuid not null references public.removed_poems (id) on delete cascade,
  created_at timestamptz not null,
  primary key (user_id, poem_id)
);
create index removed_favorites_poem_id_idx on public.removed_favorites (poem_id);

alter table public.removed_poems enable row level security;
alter table public.removed_favorites enable row level security;
revoke all on public.removed_poems, public.removed_favorites from public, anon, authenticated;

-- Removal always goes through remove_poem(), so nothing is lost by accident.
drop policy if exists poems_delete_staff on public.poems;
revoke delete on public.poems from public, anon, authenticated;

-- 2. A restored report keeps the time it was resolved. Clients cannot change
--    settings, so only restore_poem() can switch this on.
create or replace function public.stamp_report_resolution()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select auth.uid()) is not null
       and coalesce(current_setting('medbl.restoring', true), '') <> 'on' then
      new.resolved_at := null;
    end if;
  elsif new.status is distinct from old.status then
    new.resolved_at := case when new.status = 'open' then null else now() end;
  elsif (select auth.uid()) is not null then
    new.resolved_at := old.resolved_at;
  end if;
  return new;
end;
$$;

-- 3. Removing, restoring, erasing
create function public.remove_poem(p_poem_id uuid, p_reason text, p_hide_title boolean default false)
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
      'copies', (select coalesce(jsonb_agg(c.id), '[]') from public.poems c where c.canonical_poem_id = v_poem.id)
    )
  );
  insert into public.removed_favorites (user_id, poem_id, created_at)
  select f.user_id, f.poem_id, f.created_at from public.favorites f where f.poem_id = v_poem.id;

  delete from public.poems where id = v_poem.id;
end;
$$;

create function public.restore_poem(p_poem_id uuid)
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

-- Erases the text here and in the audit log. The notice stays. The submitter keeps
-- their own copy in their submissions.
create function public.erase_poem_text(p_poem_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  c_text constant text[] := '{title,body,tags,slug}';
  v_submission_id uuid;
begin
  update public.removed_poems set snapshot = null where id = p_poem_id
  returning submission_id into v_submission_id;
  update public.audit_log
  set old_row = old_row - c_text, new_row = new_row - c_text
  where (table_name = 'poems' and row_id = p_poem_id::text)
     or (table_name = 'poem_submissions' and row_id = v_submission_id::text);
end;
$$;

create function public.erase_removed_poem(p_poem_id uuid)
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
end;
$$;

create function public.purge_removed_poems()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_count integer := 0;
begin
  for v_id in
    select id from public.removed_poems
    where snapshot is not null and removed_at < now() - interval '30 days'
    for update
  loop
    perform public.erase_poem_text(v_id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- 4. Bans
create function public.ban_member(p_user_id uuid, p_reason text, p_remove_poems boolean default false)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ids uuid[] := '{}';
  v_id uuid;
begin
  perform public.ban_user(p_user_id, p_reason);
  if coalesce(p_remove_poems, false) then
    select coalesce(array_agg(id), '{}') into v_ids from public.poems where submitted_by = p_user_id;
    foreach v_id in array v_ids loop
      perform public.remove_poem(v_id, p_reason);
    end loop;
    update public.removed_poems set removed_with_ban = true where id = any (v_ids);
  end if;
  return cardinality(v_ids);
end;
$$;

create function public.unban_member(p_user_id uuid, p_restore_poems boolean default false)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_count integer := 0;
begin
  perform public.unban_user(p_user_id);
  if coalesce(p_restore_poems, false) then
    for v_id in
      select id from public.removed_poems
      where submitted_by = p_user_id and removed_with_ban
        and snapshot is not null and removed_at >= now() - interval '30 days'
    loop
      perform public.restore_poem(v_id);
      v_count := v_count + 1;
    end loop;
  end if;
  return v_count;
end;
$$;

-- 5. Lists for moderators. No emails.
create function public.list_removed_poems(p_limit integer default 20, p_offset integer default 0)
returns table (
  id uuid, poem_number integer, title text, title_hidden boolean, poet_name_am text,
  poet_name_en text, reason text, removed_at timestamptz, restorable_until timestamptz,
  removed_with_ban boolean, favorites_count bigint, total_count bigint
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
    select r.id, r.poem_number, coalesce(r.title, r.snapshot -> 'poem' ->> 'title'), r.title is null,
      r.poet_name_am, r.poet_name_en, r.reason, r.removed_at,
      case when r.snapshot is not null and r.removed_at >= now() - interval '30 days'
        then r.removed_at + interval '30 days' end,
      r.removed_with_ban,
      (select count(*) from public.removed_favorites f where f.poem_id = r.id),
      count(*) over ()
    from public.removed_poems r
    order by r.removed_at desc, r.id
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    offset greatest(0, coalesce(p_offset, 0));
end;
$$;

create function public.list_banned_members(p_limit integer default 100)
returns table (
  id uuid, poet_name_am text, poet_name_en text, banned_at timestamptz, reason text,
  poems_count bigint, restorable_count bigint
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
    select p.id, po.name_am, po.name_en, p.banned_at, p.banned_reason,
      (select count(*) from public.poems m where m.submitted_by = p.id),
      (select count(*) from public.removed_poems r
        where r.submitted_by = p.id and r.removed_with_ban and r.snapshot is not null
          and r.removed_at >= now() - interval '30 days')
    from public.profiles p
    left join public.poets po on po.id = p.poet_id
    where p.banned_at is not null
    order by p.banned_at desc, p.id
    limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

-- 6. What readers and submitters may know about their own
create function public.my_removed_favorites()
returns table (
  poem_id uuid, poem_number integer, title text, poet_name_am text, poet_name_en text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select r.id, r.poem_number, r.title, r.poet_name_am, r.poet_name_en, f.created_at
  from public.removed_favorites f
  join public.removed_poems r on r.id = f.poem_id
  where f.user_id = (select auth.uid())
  order by f.created_at desc, r.id;
$$;

create function public.clear_removed_favorite(p_poem_id uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  delete from public.removed_favorites
  where user_id = (select auth.uid()) and poem_id = p_poem_id;
$$;

create function public.my_removed_submissions()
returns table (submission_id uuid, reason text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select r.submission_id, r.reason
  from public.removed_poems r
  join public.poem_submissions s on s.id = r.submission_id
  where s.submitted_by = (select auth.uid());
$$;

-- 7. The data export includes the notices.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := (select auth.uid());
  v_profile jsonb;
  v_poet jsonb;
  v_submissions jsonb;
  v_favorites jsonb;
  v_reports jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '28000';
  end if;

  select to_jsonb(p) into v_profile
  from public.profiles p where p.id = v_uid;

  select to_jsonb(po) into v_poet
  from public.poets po
  join public.profiles p on p.poet_id = po.id
  where p.id = v_uid;

  select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc), '[]'::jsonb)
  into v_submissions
  from public.poem_submissions s where s.submitted_by = v_uid;

  select coalesce(jsonb_agg(to_jsonb(f) order by f.created_at desc), '[]'::jsonb)
  into v_favorites
  from public.favorites f where f.user_id = v_uid;

  select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]'::jsonb)
  into v_reports
  from public.reports r where r.reported_by = v_uid;

  return jsonb_build_object(
    'exported_at', now(),
    'profile', coalesce(v_profile, '{}'::jsonb),
    'poet_profile', v_poet,
    'submissions', v_submissions,
    'favorites', v_favorites,
    'removed_favorites', (select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) from public.my_removed_favorites() f),
    'reports', v_reports
  );
end;
$$;

-- 8. Who may call what
revoke execute on function
  public.remove_poem(uuid, text, boolean),
  public.restore_poem(uuid),
  public.erase_poem_text(uuid),
  public.erase_removed_poem(uuid),
  public.purge_removed_poems(),
  public.ban_member(uuid, text, boolean),
  public.unban_member(uuid, boolean),
  public.list_removed_poems(integer, integer),
  public.list_banned_members(integer),
  public.my_removed_favorites(),
  public.clear_removed_favorite(uuid),
  public.my_removed_submissions()
from public, anon, authenticated;
grant execute on function
  public.remove_poem(uuid, text, boolean),
  public.restore_poem(uuid),
  public.erase_removed_poem(uuid),
  public.ban_member(uuid, text, boolean),
  public.unban_member(uuid, boolean),
  public.list_removed_poems(integer, integer),
  public.list_banned_members(integer),
  public.my_removed_favorites(),
  public.clear_removed_favorite(uuid),
  public.my_removed_submissions()
to authenticated;

-- 9. Every night the texts older than 30 days are erased.
create extension if not exists pg_cron;
select cron.schedule('purge-removed-poems', '17 0 * * *', 'select public.purge_removed_poems()');
