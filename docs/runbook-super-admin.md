# Super admin runbook

There is exactly one super admin, enforced by the unique index `profiles_single_super_admin_idx`. The super admin is staff, and also manages moderators (`/moderate/admins`) and sees the stats (`/moderate/stats`). Everything here runs in the Supabase SQL Editor as the database owner. Never write the real email into the repository.

## Assign

```sql
begin;
select set_config('medbl.role_change', 'on', true);
update public.profiles set role = 'super_admin'
where id = (select id from auth.users where lower(email) = lower('<<SUPER_ADMIN_EMAIL>>'));
commit;

-- Must return exactly one row.
select id from public.profiles where role = 'super_admin';
```

If the update changes no row, that account has not signed up yet.

## Transfer, or recover after losing access

If the account still exists but you cannot sign in, reset its password first; that needs no role change. To move the role to another registered account, demote and assign in one transaction, in this order (the index allows only one super admin at a time):

```sql
begin;
select set_config('medbl.role_change', 'on', true);
update public.profiles set role = 'member' where role = 'super_admin';
update public.profiles set role = 'super_admin'
where id = (select id from auth.users where lower(email) = lower('<<NEW_SUPER_ADMIN_EMAIL>>'));
commit;
```

Check that one row comes back from the query above. If none does, run the assignment again: without a super admin, moderators keep working, but nobody can add or remove them.

If the account may be compromised, also follow `docs/RUNBOOK.md`, section 6.

## Why only functions change roles

- `set_moderator()` is the only way a signed-in person can change a role. It checks for the super admin, only moves people between `member` and `moderator`, and refuses banned accounts.
- The trigger `guard_role_change()` rejects any other role change made with a user session, even if a policy or grant is loosened by mistake.
- Every change is written to `audit_log`.
- `ban_user()` and `delete_my_account()` refuse the super admin.
- `set_user_role()` is retired: signed-in users cannot execute it. The old `admin` value stays in the enum because Postgres cannot drop enum values, but no account uses it.
