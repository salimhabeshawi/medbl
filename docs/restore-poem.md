# Restore a Deleted Poem from `audit_log`

> Only for poems deleted before 2026-12-30. Newer ones are restored at `/moderate/removed`.

Run as database owner in the Supabase SQL Editor:

```sql
-- 1. Find the deleted poem snapshot
select id, occurred_at, actor_id, row_id, old_row
from public.audit_log
where table_name = 'poems'
  and operation = 'DELETE'
order by occurred_at desc
limit 20;

-- 2. Re-insert from old_row (replace <audit-entry-id>)
insert into public.poems (
  id, poem_number, poet_id, title, body, tags,
  category_id, attribution_status, source, submitted_by, created_at, view_count
)
select
  (old_row ->> 'id')::uuid,
  (old_row ->> 'poem_number')::int,
  (old_row ->> 'poet_id')::uuid,
  old_row ->> 'title',
  old_row ->> 'body',
  case when old_row -> 'tags' is null or jsonb_typeof(old_row -> 'tags') = 'null'
       then null
       else array(select jsonb_array_elements_text(old_row -> 'tags'))
  end,
  nullif(old_row ->> 'category_id', '')::uuid,
  (old_row ->> 'attribution_status')::public.attribution_status,
  old_row ->> 'source',
  nullif(old_row ->> 'submitted_by', '')::uuid,
  (old_row ->> 'created_at')::timestamptz,
  coalesce((old_row ->> 'view_count')::int, 0)
from public.audit_log
where id = '<audit-entry-id>'
  and table_name = 'poems'
  and operation = 'DELETE';
```
