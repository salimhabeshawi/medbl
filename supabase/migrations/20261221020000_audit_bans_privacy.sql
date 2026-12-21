-- Audit log, user ban system, admin role management, and privacy lifecycle RPCs
-- (Sections 7 & 8 — additive & idempotent).

-- 1. Trigger-based audit log (cannot be bypassed by direct updates)
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  actor_id uuid,
  table_name text not null,
  operation text not null check (operation in ('INSERT', 'UPDATE', 'DELETE')),
  row_id text,
  old_row jsonb,
  new_row jsonb,
  changed_columns text[]
);

create index if not exists audit_log_occurred_at_idx
  on public.audit_log (occurred_at desc);

create index if not exists audit_log_table_name_idx
  on public.audit_log (table_name, occurred_at desc);

alter table public.audit_log enable row level security;

revoke all on table public.audit_log from public, anon, authenticated;
grant select on table public.audit_log to authenticated;

drop policy if exists audit_log_select_staff on public.audit_log;
create policy audit_log_select_staff
  on public.audit_log
  for select
  to authenticated
  using (public.is_staff());

-- 2. Ban columns on profiles
alter table public.profiles
  add column if not exists banned_at timestamptz,
  add column if not exists banned_reason text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_banned_reason_valid') then
    alter table public.profiles add constraint profiles_banned_reason_valid
      check (banned_reason is null or (char_length(banned_reason) <= 500 and banned_reason !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]'));
  end if;
end;
$$;

create or replace function public.is_banned()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and banned_at is not null
  );
$$;

revoke all on function public.is_banned() from public, anon;
grant execute on function public.is_banned() to authenticated;

-- Prevent members from modifying their own role, banned_at, or banned_reason
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    and banned_at is not distinct from (select p.banned_at from public.profiles p where p.id = (select auth.uid()))
    and banned_reason is not distinct from (select p.banned_reason from public.profiles p where p.id = (select auth.uid()))
  );

-- Enforce ban status on member write policies
drop policy if exists poem_submissions_insert_own on public.poem_submissions;
create policy poem_submissions_insert_own
  on public.poem_submissions
  for insert
  to authenticated
  with check ((select auth.uid()) = submitted_by and not public.is_banned());

drop policy if exists poem_submissions_update_own on public.poem_submissions;
create policy poem_submissions_update_own
  on public.poem_submissions
  for update
  to authenticated
  using ((select auth.uid()) = submitted_by and status = 'pending'::request_status and not public.is_banned())
  with check ((select auth.uid()) = submitted_by and status = 'pending'::request_status and not public.is_banned());

drop policy if exists reports_insert_authenticated on public.reports;
create policy reports_insert_authenticated
  on public.reports
  for insert
  to authenticated
  with check ((select auth.uid()) = reported_by and not public.is_banned());

drop policy if exists favorites_insert_own on public.favorites;
create policy favorites_insert_own
  on public.favorites
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id and not public.is_banned());

-- 3. Generic audit trigger function (skips view_count-only poem updates & no-op profile updates)
create or replace function public.log_audit_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_old jsonb := null;
  v_new jsonb := null;
  v_row_id text := null;
  v_changed text[] := null;
begin
  if tg_op = 'INSERT' then
    v_new := to_jsonb(new);
    v_row_id := coalesce(v_new ->> 'id', '');
  elsif tg_op = 'DELETE' then
    v_old := to_jsonb(old);
    v_row_id := coalesce(v_old ->> 'id', '');
  else
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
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
$$;

revoke all on function public.log_audit_event() from public, anon, authenticated;

drop trigger if exists trg_audit_poems on public.poems;
create trigger trg_audit_poems
  after insert or update or delete on public.poems
  for each row execute function public.log_audit_event();

drop trigger if exists trg_audit_poem_submissions on public.poem_submissions;
create trigger trg_audit_poem_submissions
  after insert or update or delete on public.poem_submissions
  for each row execute function public.log_audit_event();

drop trigger if exists trg_audit_poets on public.poets;
create trigger trg_audit_poets
  after insert or update or delete on public.poets
  for each row execute function public.log_audit_event();

drop trigger if exists trg_audit_categories on public.categories;
create trigger trg_audit_categories
  after insert or update or delete on public.categories
  for each row execute function public.log_audit_event();

drop trigger if exists trg_audit_reports on public.reports;
create trigger trg_audit_reports
  after insert or update or delete on public.reports
  for each row execute function public.log_audit_event();

drop trigger if exists trg_audit_profiles on public.profiles;
create trigger trg_audit_profiles
  after update on public.profiles
  for each row execute function public.log_audit_event();

-- 4. Staff ban / unban RPCs (staff cannot ban staff)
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
  if v_target_role in ('moderator', 'admin') then
    raise exception 'Staff accounts cannot be banned.' using errcode = '42501';
  end if;

  update public.profiles
  set banned_at = now(), banned_reason = v_clean_reason
  where id = p_user_id;
end;
$$;

revoke all on function public.ban_user(uuid, text) from public, anon;
grant execute on function public.ban_user(uuid, text) to authenticated;

create or replace function public.unban_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'Not authorized.' using errcode = '42501';
  end if;
  update public.profiles
  set banned_at = null, banned_reason = null
  where id = p_user_id;
end;
$$;

revoke all on function public.unban_user(uuid) from public, anon;
grant execute on function public.unban_user(uuid) to authenticated;

-- 5. Admin-only role change RPC (refuses to remove the last admin)
create or replace function public.set_user_role(p_user_id uuid, p_role public.user_role)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_current_role public.user_role;
  v_admin_count integer;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  select role into v_current_role from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'User not found.' using errcode = 'P0002';
  end if;

  if v_current_role = 'admin' and p_role <> 'admin' then
    select count(*) into v_admin_count from public.profiles where role = 'admin';
    if v_admin_count <= 1 then
      raise exception 'Cannot remove the last admin account.' using errcode = 'P0001';
    end if;
  end if;

  update public.profiles set role = p_role where id = p_user_id;
end;
$$;

revoke all on function public.set_user_role(uuid, public.user_role) from public, anon;
grant execute on function public.set_user_role(uuid, public.user_role) to authenticated;

-- 6. Privacy lifecycle RPCs (export_my_data & delete_my_account)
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
    'reports', v_reports
  );
end;
$$;

revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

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
  if v_role in ('moderator', 'admin') then
    raise exception 'Staff accounts cannot self-delete. Demote the account first.' using errcode = '42501';
  end if;

  -- FK rules handle lifecycle:
  --   profiles, favorites, poem_submissions -> ON DELETE CASCADE
  --   poems.submitted_by, poets.created_by, reports.reported_by -> ON DELETE SET NULL
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
