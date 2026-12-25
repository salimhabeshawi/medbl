# Role management

| Role | Can do |
|---|---|
| `member` | Submit, favorite, report |
| `moderator` | Everything under `/moderate` except the two super-admin sections |
| `super_admin` | Everything a moderator can, plus `/moderate/admins` and `/moderate/stats`. Exactly one account |

- **Add or remove a moderator:** the super admin does this at `/moderate/admins`. It applies on the person's next request and is audited.
- **Assign, transfer, or recover the super admin:** see `docs/runbook-super-admin.md`.
- **Suspend a member** (staff only, cannot target staff, audited):

```sql
select public.ban_user('<user-uuid>', 'Repeated spam submissions');
select public.unban_user('<user-uuid>');
```
