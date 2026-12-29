# Role management

| Role | Can do |
|---|---|
| `member` | Submit, favorite, report |
| `moderator` | Everything under `/moderate` except the two super-admin sections |
| `super_admin` | Everything a moderator can, plus `/moderate/admins` and `/moderate/stats`. Exactly one account |

- **Add or remove a moderator:** the super admin does this at `/moderate/admins`. It applies on the person's next request and is audited.
- **Assign, transfer, or recover the super admin:** see `docs/runbook-super-admin.md`.
- **Ban a member** (staff only, cannot target staff, audited): **Ban submitter** on a report or submission card. Their poems stay unless the moderator chooses to remove them too. Poems that wait for review are rejected. Lift a ban, or remove the poems later, at `/moderate/removed`. By SQL, without touching poems:

```sql
select public.ban_user('<user-uuid>', 'Repeated spam submissions');
select public.unban_user('<user-uuid>');
```

- **Poets** (`/moderate/poets`): verify only when you know the record belongs to the poet. Look at "Star paused" regularly: these poets changed their name. Joining two records cannot be undone.

- **Repeated poems**: a waiting poem that looks like another one is marked on its card and listed under "Look like repeats". Compare first: folk poems often share lines and are still poems of their own. "Use to complete" replaces the published text at once; the old text stays in the audit log. Published pairs are at `/moderate/repeats`.
