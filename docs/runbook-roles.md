# Role Management Runbook

No default admin exists in migrations. Run as database owner in the Supabase SQL Editor:

```sql
-- Bootstrap the first admin (replace email with your account email)
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');

-- Promote/demote once logged in as an admin (audited, refuses removing last admin)
select public.set_user_role('<user-uuid>', 'moderator');
select public.set_user_role('<user-uuid>', 'member');

-- Ban / unban a member (staff-only, cannot ban staff, audited)
select public.ban_user('<user-uuid>', 'Repeated spam submissions');
select public.unban_user('<user-uuid>');
```
