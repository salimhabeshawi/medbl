# Manual Pre-Launch Security Checklist

These tasks require dashboard/account access and cannot be automated from the repo.

## 1. Supabase Auth (`hnyuperzyvewzoorhexe`)
- [ ] **Authentication → Sign In / Providers → Email:** Confirm email = **ON**; Secure email change = **ON**; Require current password when updating = **ON**; Minimum password length = **8+**; Leaked password protection = **ON** (fixes advisor warning `auth_leaked_password_protection`).
- [ ] **Authentication → Sign In / Providers:** Anonymous sign-ins = **OFF**; unused providers = **OFF**.
- [ ] **Authentication → Attack Protection:** Configure **Cloudflare Turnstile** with its secret key (and add `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to Vercel).
- [ ] **Authentication → URL Configuration:** Set Site URL = `https://medbl.et`. Restrict Redirect URLs to `https://medbl.et/**` (and `https://www.medbl.et/**` if used); remove `localhost` and `medbl.vercel.app` from production.
- [ ] **Authentication → Rate Limits:** Review email send, token refresh, and sign-in limits.

## 2. Custom SMTP
- [ ] Configure a transactional SMTP provider (Resend / Postmark / SES) with sender `no-reply@medbl.et`.
- [ ] Add **SPF, DKIM, and DMARC** DNS records for `medbl.et`.
- [ ] Update branded bilingual email templates (confirmation, email change, password reset).

## 3. Google Cloud OAuth
- [ ] Consent screen status = **In production** (verification complete).
- [ ] Restrict Authorized Redirect URIs to Supabase's callback URL only.
- [ ] Test Google sign-in with an external Gmail account not on your dev team.

## 4. Supabase Database & Plan
- [ ] Take a manual `pg_dump` / `supabase db dump` backup locally before any future migration.
- [ ] Review **Database → Advisors → Security Advisor & Performance Advisor**.
- [ ] Decide **Free vs Pro** (Pro adds automated daily backups and disables project pausing).
- [ ] Enable billing/usage alerts.
- [ ] Configure GitHub Actions backup secrets (`SUPABASE_DB_URL`, `BACKUP_AGE_PUBLIC_KEY`, `BACKUP_S3_*`, `BACKUP_BUCKET`) and perform one **restore drill** into a scratch local DB.

## 5. Vercel
- [ ] **Project Settings → Deployment Protection:** Enable Vercel Authentication for Preview/Development deployments.
- [ ] **Domains:** Set `medbl.et` primary with automatic redirect from `www` / `*.vercel.app`.
- [ ] **Environment Variables:** Scope strictly (Production vs Preview — never point Preview at production DB!). Add `NEXT_PUBLIC_SITE_URL=https://medbl.et`.
- [ ] **Firewall / WAF:** Add the 3 free rules documented in `docs/monitoring.md`.
- [ ] Enable **2FA** on Vercel account; review Hobby (non-commercial) vs Pro plan terms.

## 6. GitHub
- [ ] **Settings → Branches:** Protect `main` (require PR, require CI checks, block force-push & deletion).
- [ ] **Settings → Code security:** Enable **Secret scanning** and **Push protection**.
- [ ] Require approval on the `production` GitHub Environment (used by `backup.yml`).
- [ ] Enable **2FA** on GitHub.

## 7. Accounts, DNS & Monitoring
- [ ] 2FA + offline recovery codes on: GitHub, Vercel, Supabase, Google Cloud, Domain Registrar, Cloudflare, email provider.
- [ ] Domain registrar lock + auto-renew ON.
- [ ] Add DNS **CAA** record restricting certificate issuers (e.g. `letsencrypt.org`).
- [ ] Set up free uptime monitor pinging `https://medbl.et/api/health` → alert `contact@medbl.et`.
- [ ] Verify `contact@medbl.et` is actively monitored (48h response SLA for security/takedown requests).

## 8. Final Real-Device, Accessibility & Legal Checks
- [ ] Walk main flows on Android Chrome and iOS Safari.
- [ ] Perform one screen-reader pass (VoiceOver / TalkBack).
- [ ] Review `/privacy` and `/terms` (update "Last updated" date and confirm `contact@medbl.et` and any new processors: Cloudflare Turnstile, Upstash Redis, Sentry).
- [ ] After exercising all flows with `Content-Security-Policy-Report-Only`, confirm zero violations in browser console and approve **CHECKPOINT C** to switch to enforcing `Content-Security-Policy`.
