-- Super admin role, step 2 of 3: helpers, invariants, and the role-change guard.
--
-- Role model:
--   member       read, favorite, submit
--   moderator    every /moderate power
--   super_admin  at most ONE account; moderator powers + moderators + stats
--   admin        DEPRECATED enum value (cannot be dropped safely). Grants
--                moderator-level staff powers only, never role management.

-- 1. Helpers
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'super_admin'
  );
$$;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated, service_role;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role in ('moderator', 'admin', 'super_admin')
  )
$$;

comment on function public.is_admin() is
  'DEPRECATED: legacy admin role only. Use is_staff() or is_super_admin().';

-- 2. At most one super admin in the whole system.
create unique index if not exists profiles_single_super_admin_idx
  on public.profiles ((true))
  where role = 'super_admin';

-- 3. Only audited functions may change a role. The SQL editor and migrations
--    carry no JWT (auth.uid() is null), so bootstrap and recovery still work.
create or replace function public.guard_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and (select auth.uid()) is not null
     and coalesce(current_setting('medbl.role_change', true), '') <> 'on' then
    raise exception 'Roles can only be changed through set_moderator().'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_role_change() from public, anon, authenticated;

drop trigger if exists trg_guard_role_change on public.profiles;
create trigger trg_guard_role_change
  before update on public.profiles
  for each row execute function public.guard_role_change();

-- 4. Retire the legacy admin's role-management paths.
drop policy if exists profiles_update_admin_all on public.profiles;
revoke all on function public.set_user_role(uuid, public.user_role)
  from public, anon, authenticated;
comment on function public.set_user_role(uuid, public.user_role) is
  'DEPRECATED: replaced by set_moderator(). Not executable by any client role.';

-- 5. The super admin is staff everywhere staff accounts are protected.
create or replace function public.ban_user(p_user_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_target_role public.user_role;
  v_clean_reason text := btrim(coalesce(p_reason, ''));
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  if p_user_id is null then
    raise exception 'User id is required.' using errcode = '22023';
  end if;
  if char_length(v_clean_reason) < 1 or char_length(v_clean_reason) > 500 then
    raise exception 'Ban reason must be between 1 and 500 characters.' using errcode = '22023';
  end if;

  select role into v_target_role from public.profiles where id = p_user_id;
  if not found then
    raise exception 'User not found.' using errcode = 'P0002';
  end if;
  if v_target_role in ('moderator', 'admin', 'super_admin') then
    raise exception 'Staff accounts cannot be banned.' using errcode = '42501';
  end if;

  update public.profiles
  set banned_at = now(), banned_reason = v_clean_reason
  where id = p_user_id;
end;
$$;

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role public.user_role;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '28000';
  end if;

  select role into v_role from public.profiles where id = v_uid;
  if v_role in ('moderator', 'admin', 'super_admin') then
    raise exception 'Staff accounts cannot self-delete. Demote the account first.' using errcode = '42501';
  end if;

  -- FK rules handle lifecycle:
  --   profiles, favorites, poem_submissions -> ON DELETE CASCADE
  --   poems.submitted_by, poets.created_by, reports.reported_by -> ON DELETE SET NULL
  delete from auth.users where id = v_uid;
end;
$$;
