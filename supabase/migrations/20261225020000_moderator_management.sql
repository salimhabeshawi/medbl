-- Super admin role, step 3 of 3: moderator management RPCs.
-- Every function here is super-admin-only and is the only place in the app
-- where account emails are returned.

-- "Moderator since" is read from the audit trail.
create index if not exists audit_log_profile_row_idx
  on public.audit_log (row_id, occurred_at desc)
  where table_name = 'profiles';

-- Internal: decorates a list of user ids. No client EXECUTE.
create or replace function public.admin_user_rows(p_ids uuid[])
returns table (
  id uuid,
  email text,
  role public.user_role,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  providers text[],
  poet_name_am text,
  poet_name_en text,
  poems_count bigint,
  is_banned boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    u.id,
    u.email::text,
    p.role,
    u.created_at,
    u.last_sign_in_at,
    coalesce(
      (select array_agg(distinct i.provider order by i.provider)
       from auth.identities i where i.user_id = u.id),
      '{}'::text[]
    ),
    po.name_am,
    po.name_en,
    (select count(*) from public.poems pm where pm.submitted_by = u.id),
    p.banned_at is not null
  from auth.users u
  join public.profiles p on p.id = u.id
  left join public.poets po on po.id = p.poet_id
  where u.id = any (p_ids);
$$;

revoke all on function public.admin_user_rows(uuid[]) from public, anon, authenticated;

create or replace function public.search_users_for_admin(
  p_query text,
  p_limit integer default 20
)
returns table (
  id uuid,
  email text,
  role public.user_role,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  providers text[],
  poet_name_am text,
  poet_name_en text,
  poems_count bigint,
  is_banned boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_term text := lower(btrim(coalesce(p_query, '')));
  v_like text;
  v_ids uuid[];
begin
  if not public.is_super_admin() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  if char_length(v_term) < 2 or char_length(v_term) > 120 then
    return;
  end if;

  v_like := replace(replace(replace(v_term, '\', '\\'), '%', '\%'), '_', '\_');

  -- Rank and limit first, so the per-user lookups only run for returned rows.
  select array_agg(m.id order by m.rank, m.created_at desc, m.id)
  into v_ids
  from (
    select
      u.id,
      u.created_at,
      case
        when v_term in (lower(u.email), lower(po.name_am), lower(po.name_en)) then 0
        when lower(u.email) like v_like || '%' escape '\'
          or lower(po.name_am) like v_like || '%' escape '\'
          or lower(po.name_en) like v_like || '%' escape '\' then 1
        else 2
      end as rank
    from auth.users u
    join public.profiles p on p.id = u.id
    left join public.poets po on po.id = p.poet_id
    where lower(u.email) like '%' || v_like || '%' escape '\'
       or lower(po.name_am) like '%' || v_like || '%' escape '\'
       or lower(po.name_en) like '%' || v_like || '%' escape '\'
    order by 3, 2 desc, 1
    limit greatest(1, least(coalesce(p_limit, 20), 50))
  ) m;

  return query
    select r.*
    from public.admin_user_rows(v_ids) r
    order by array_position(v_ids, r.id);
end;
$$;

create or replace function public.recent_users_for_admin(p_limit integer default 10)
returns table (
  id uuid,
  email text,
  role public.user_role,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  providers text[],
  poet_name_am text,
  poet_name_en text,
  poems_count bigint,
  is_banned boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  if not public.is_super_admin() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;

  select array_agg(m.id order by m.created_at desc, m.id)
  into v_ids
  from (
    select u.id, u.created_at
    from auth.users u
    order by u.created_at desc, u.id
    limit greatest(1, least(coalesce(p_limit, 10), 50))
  ) m;

  return query
    select r.*
    from public.admin_user_rows(v_ids) r
    order by array_position(v_ids, r.id);
end;
$$;

-- Includes the super admin (first), so the page can show the fixed row.
create or replace function public.list_moderators()
returns table (
  id uuid,
  email text,
  role public.user_role,
  last_sign_in_at timestamptz,
  poet_name_am text,
  poet_name_en text,
  reviews_done bigint,
  moderator_since timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;

  return query
    select
      u.id,
      u.email::text,
      p.role,
      u.last_sign_in_at,
      po.name_am,
      po.name_en,
      (select count(*) from public.poem_submissions s
        where s.reviewed_by = u.id and s.status <> 'pending')
      + (select count(*) from public.reports r
        where r.resolved_by = u.id and r.status = 'resolved'),
      (select max(a.occurred_at) from public.audit_log a
        where a.table_name = 'profiles'
          and a.row_id = u.id::text
          and 'role' = any (a.changed_columns)
          and a.new_row ->> 'role' = p.role::text)
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.poets po on po.id = p.poet_id
    where p.role in ('moderator', 'admin', 'super_admin')
    order by (p.role = 'super_admin') desc, u.created_at, u.id;
end;
$$;

-- The ONLY way a signed-in user can change a role. trg_audit_profiles records
-- the actor, target, old role and new role.
create or replace function public.set_moderator(
  p_user_id uuid,
  p_make_moderator boolean
)
returns public.user_role
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.user_role;
  v_banned_at timestamptz;
  v_new public.user_role;
begin
  if not public.is_super_admin() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  if p_user_id is null or p_make_moderator is null then
    raise exception 'User and action are required.' using errcode = '22023';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'You cannot change your own role.' using errcode = '42501';
  end if;

  select role, banned_at into v_role, v_banned_at
  from public.profiles
  where id = p_user_id
  for update;

  if not found then
    raise exception 'User not found.' using errcode = 'P0002';
  end if;
  if v_role = 'super_admin' then
    raise exception 'The super admin role cannot be changed here.' using errcode = '42501';
  end if;
  if p_make_moderator and v_banned_at is not null then
    raise exception 'A banned user cannot be made a moderator.' using errcode = 'P0001';
  end if;

  v_new := (case when p_make_moderator then 'moderator' else 'member' end)::public.user_role;
  if v_role = v_new then
    return v_new;
  end if;

  perform set_config('medbl.role_change', 'on', true);
  update public.profiles set role = v_new where id = p_user_id;
  perform set_config('medbl.role_change', '', true);

  return v_new;
end;
$$;

revoke all on function public.search_users_for_admin(text, integer) from public, anon;
revoke all on function public.recent_users_for_admin(integer) from public, anon;
revoke all on function public.list_moderators() from public, anon;
revoke all on function public.set_moderator(uuid, boolean) from public, anon;
grant execute on function public.search_users_for_admin(text, integer) to authenticated;
grant execute on function public.recent_users_for_admin(integer) to authenticated;
grant execute on function public.list_moderators() to authenticated;
grant execute on function public.set_moderator(uuid, boolean) to authenticated;
