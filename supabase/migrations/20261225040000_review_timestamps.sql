-- When a submission was reviewed / a report was resolved. Moderation-time
-- stats depend on these; rows reviewed before this migration stay null unless
-- the audit log knows when it happened.
alter table public.poem_submissions add column if not exists reviewed_at timestamptz;
alter table public.reports add column if not exists resolved_at timestamptz;

update public.poem_submissions s
set reviewed_at = a.at
from (
  select row_id, max(occurred_at) as at
  from public.audit_log
  where table_name = 'poem_submissions' and operation = 'UPDATE'
    and old_row ->> 'status' = 'pending' and new_row ->> 'status' <> 'pending'
  group by row_id
) a
where a.row_id = s.id::text and s.status <> 'pending' and s.reviewed_at is null;

update public.reports r
set resolved_at = a.at
from (
  select row_id, max(occurred_at) as at
  from public.audit_log
  where table_name = 'reports' and operation = 'UPDATE'
    and old_row ->> 'status' = 'open' and new_row ->> 'status' = 'resolved'
  group by row_id
) a
where a.row_id = r.id::text and r.status = 'resolved' and r.resolved_at is null;

-- The database owns these columns: submitters can update their own pending
-- rows, so a client-sent value is always ignored.
create or replace function public.stamp_submission_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select auth.uid()) is not null then
      new.reviewed_at := null;
    end if;
  elsif new.status is distinct from old.status then
    new.reviewed_at := case when new.status = 'pending' then null else now() end;
  elsif (select auth.uid()) is not null then
    new.reviewed_at := old.reviewed_at;
  end if;
  return new;
end;
$$;

create or replace function public.stamp_report_resolution()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select auth.uid()) is not null then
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

revoke all on function public.stamp_submission_review() from public, anon, authenticated;
revoke all on function public.stamp_report_resolution() from public, anon, authenticated;

drop trigger if exists trg_stamp_submission_review on public.poem_submissions;
create trigger trg_stamp_submission_review
  before insert or update on public.poem_submissions
  for each row execute function public.stamp_submission_review();

drop trigger if exists trg_stamp_report_resolution on public.reports;
create trigger trg_stamp_report_resolution
  before insert or update on public.reports
  for each row execute function public.stamp_report_resolution();

-- Range scans used by the stats functions.
create index if not exists poems_created_at_idx on public.poems (created_at);
create index if not exists favorites_created_at_idx on public.favorites (created_at) include (poem_id, user_id);
create index if not exists poem_submissions_created_at_idx on public.poem_submissions (created_at);
create index if not exists poem_submissions_reviewed_at_idx on public.poem_submissions (reviewed_at) where reviewed_at is not null;
create index if not exists poem_submissions_submitted_by_idx on public.poem_submissions (submitted_by);
create index if not exists reports_created_at_idx on public.reports (created_at);
create index if not exists reports_resolved_at_idx on public.reports (resolved_at) where resolved_at is not null;
