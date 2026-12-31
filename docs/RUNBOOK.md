# Medbl Security Runbook

## 1. Roll back a Vercel deploy
1. Vercel Dashboard → **Medbl** → **Deployments**.
2. Locate the last known-good production deployment → **⋯ → Promote to Production**.
3. Verify `bash scripts/security-smoke.sh https://medbl.et`.

## 2. Bad database migration (forward-fix only)
- Never edit or delete an already-applied migration.
- Create a new migration: `npx supabase migration new fix_<issue>`.
- Apply locally/staging first, verify, then push: `npx supabase db push`.

## 3. Restore a removed poem
- Within 30 days: `/moderate/removed` → **Restore**. Number, address, reads, likes, and reports come back.
- After 30 days, or after **Erase now**, the text is gone from the database, including `audit_log`. Only a backup from before still has it.
- Poems deleted before 2026-12-30 are only in `audit_log`: see [restore-poem.md](./restore-poem.md).

## 4. Disable signups quickly (under attack)
1. Supabase Dashboard → **Authentication → Sign In / Providers → Email**.
2. Temporarily toggle **Enable new user signups** OFF and save.
3. Also enable/tighten Cloudflare Turnstile CAPTCHA and Vercel WAF rate-limit rules.

## 5. Rotate every secret (order & impact)
1. **Supabase DB password:** Dashboard → Settings → Database → Reset password → update GitHub Secret `SUPABASE_DB_URL` immediately. *(Breaks CLI/backup workflow until updated.)*
2. **Supabase publishable key:** Only rotate if accidentally replaced with a secret key; update Vercel Production/Preview + redeploy.
3. **Google OAuth client secret:** Google Cloud Console → APIs & Services → Credentials → rotate secret → immediately paste into Supabase Auth → Providers → Google. *(Brief login outage during swap.)*
4. **Cloudflare Turnstile secret:** Cloudflare Dashboard → Turnstile → rotate → update Supabase Auth CAPTCHA secret; update `NEXT_PUBLIC_TURNSTILE_SITE_KEY` only if site key changed.
5. **Upstash Redis token:** Upstash Console → rotate REST token → update Vercel env vars → redeploy. *(App falls back to Postgres rate limiter seamlessly during swap.)*
6. **Sentry auth token:** Sentry → Auth Tokens → revoke & regenerate → update Vercel build env.
7. **SMTP credentials:** SMTP provider → regenerate key → update Supabase Auth → SMTP settings. The sign-in email uses its own Resend key: create a new sending-only key scoped to `medbl.et` → update `RESEND_API_KEY` in Vercel Production → redeploy → delete the old key in Resend. *(If the key leaked, delete it first; sign-in still works without it.)*
8. **Backup `age` keypair:** Generate new keypair (`age-keygen -o backup-key.txt`), store private key offline (password manager), update GitHub Secret `BACKUP_AGE_PUBLIC_KEY`. *(Keep old private key to decrypt prior backups.)*

## 6. Compromised moderator or super admin account
1. Revoke all sessions in Supabase Dashboard → Authentication → Users → target user → **Sign out / Revoke**.
2. Moderator: remove them at `/moderate/admins`. Super admin: follow `docs/runbook-super-admin.md`.
3. Inspect `public.audit_log` for every action by `actor_id = '<user-uuid>'` over the compromise window and restore altered/deleted poems.
4. Rotate credentials and enable 2FA on all staff accounts.

## 7. Takedown / copyright / legal request
- Inbox: `contact@medbl.et` (target acknowledgment ≤ 48h).
- Record receipt date, poem ID/number, claimant, and evidence.
- If credible: mark poem **disputed** immediately via `/moderate/reports` (adds public disputed badge while preserving record), verify ownership/source, then republish or remove it there (recoverable for 30 days at `/moderate/removed`).
- If the law requires the text to be erased at once: remove it, then `/moderate/removed` → **Erase now**. Backups keep older copies until they expire, and the submitter keeps their own submission.

## 8. Outage communication template
> "Medbl is currently experiencing intermittent availability. Our team is investigating and working to restore normal service. Thank you for your patience."

## 9. Launch day and other busy days
What runs out first, and where to change it:

| Limit | Value | Where |
|---|---|---|
| Emails | 100 a day, 3,000 a month (Resend, free plan) | Resend → Usage. Pro removes the daily limit |
| Account emails per hour | default 30; raise to 100 before announcing | Supabase → Authentication → Rate Limits |
| Sign-ups and sign-ins at Supabase | default 30 per 5 minutes; raise to 300 before announcing. Our server calls Supabase, so many people can count as one address | the same page |
| Sign-ups and sign-ins per address | `signupIp`, `loginIp`, `oauthCallbackIp` | `lib/rate-limit.ts` |
| Posts to the sign-in forms per address | Vercel firewall rule "Rate limit auth POST" | Vercel → Firewall |

- People say no confirmation email arrives: look at Resend first. If the 100 are used up, they
  can join with Google, or wait until midnight UTC (03:00 in Addis Ababa).
- Confirming by email costs one email, joining with Google none. At most 30 emails a day are
  "you signed in" emails (`signInEmail`).
- Turn off the bar above the header with `LAUNCH_BAR` in `lib/launch-bar.ts`.

## 10. Restore a backup
Backups are in Cloudflare R2 (`medbl-backups/daily`, one per night). The private key is only in
`~/medbl-backup.key` and its offline copy; without it no backup can be read.

**Test it** a few times a year, on this computer only: download the newest file from Cloudflare,
start a local Supabase stack with all migrations, then
`bash scripts/restore-drill.sh <file>`. It prints only numbers and cleans up after itself.

**In an emergency:** a backup holds the data and structure of `public` and `auth`, but NOT the
access rights or the nightly `pg_cron` job. Never load it into an empty project by itself:

1. Create a new Supabase project and apply every migration (`npx supabase db push`). They bring
   the access rights and the nightly job.
2. Load only the data, with `session_replication_role = replica`, the way steps 1 and 3 of
   `scripts/restore-drill.sh` do it. Compare the counts. If a column of an `auth` table is
   missing, the new project has an older Auth version than the old one: update it first.
3. Set up Auth again (Google, SMTP, Turnstile, addresses, rate limits), then point the Vercel
   variables and the GitHub secret `SUPABASE_DB_URL` at the new project.
