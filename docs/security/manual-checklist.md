# Manual Pre-Launch Security Checklist

These tasks require dashboard/account access and cannot be automated from the repo.

## 1. Supabase Auth (`hnyuperzyvewzoorhexe`)
- [x] **Authentication → Sign In / Providers → Email:** Confirm email = **ON**; Secure email change = **ON**; Require current password when updating = **ON**; Minimum password length = **8+**; Password requirements = **lowercase, uppercase letters, digits and symbols** (the sign-up form lists the same rules from `lib/password.ts`; change both together) *(Note: Leaked password protection is **Pro-only** — revisit on upgrade).*
- [x] **Authentication → Sign In / Providers:** Anonymous sign-ins = **OFF**; unused providers = **OFF**.
- [x] **Authentication → Attack Protection:** Configured **Cloudflare Turnstile** with rotated secret key (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` set in Vercel, widget wired on `/login`, `/signup`, and `/forgot-password` via PR #12).
- [x] **Authentication → URL Configuration:** Site URL and Redirect URLs restricted to `medbl.et` / `www.medbl.et` (`localhost` and `medbl.vercel.app` removed from production).
- [x] **Authentication → Rate Limits:** Reviewed.

## 2. Custom SMTP
- [x] Configured **Resend** (`smtp.resend.com`, port `465`, sending-only API key scoped to `medbl.et`) with sender `no-reply@medbl.et` and Receiving **OFF** (Zoho Mail MX records preserved for `contact@medbl.et`).
- [x] **SPF, DKIM, and DMARC** DNS records verified live for `medbl.et` (`_dmarc` TXT = `v=DMARC1; p=none; rua=mailto:contact@medbl.et`).
- [ ] Paste `supabase/templates/confirmation.html` and `recovery.html` into Supabase → Authentication → Emails, after `/auth/confirm` is live. Without them the links only work in the browser that asked.

## 3. Google Cloud OAuth
- [x] Consent screen status = **In production**.
- [x] Authorized Redirect URIs restricted to Supabase callback URL (`https://hnyuperzyvewzoorhexe.supabase.co/auth/v1/callback`).
- [x] Tested Google sign-in with an external Gmail account.

## 4. Supabase Database & Plan
- [x] **GitHub Actions automated encrypted backups** configured (`backup.yml`, post-quantum `age v1.4.0` + Cloudflare R2 `medbl-backups`, PRs #13 & #14) and verified green (`run 51536508787`).
- [ ] Periodically review **Database → Advisors → Security Advisor & Performance Advisor**.
- [ ] Decide **Free vs Pro** (Pro adds automated daily backups, disables project pausing, and unlocks `auth_leaked_password_protection`).
- [x] **Restore drill** passed on 2026-12-31 with the backup of 2026-12-30 (`scripts/restore-drill.sh`, see `docs/RUNBOOK.md` section 10). Repeat once there are real poems, then a few times a year.

## 5. Vercel
- [x] **Project Settings → Deployment Protection:** Vercel Authentication enabled for Preview/Development deployments.
- [x] **Domains:** `medbl.et` primary; `www.medbl.et` `308`-redirects to `https://medbl.et/` (since 2026-12-31).
- [x] **Environment Variables:** `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` set via Vercel CLI. *(Note: Supabase env vars are shared with Preview until a staging project is created.)*
- [x] **Firewall / WAF:** Enabled **Block scanners** rule + **Rate limit auth POST** rule (Hobby allows 1 rate-limit rule; `/api/*` is already rate-limited in Postgres).
- [x] **2FA** enabled on Vercel account.

## 6. GitHub
- [x] **Settings → Branches / Rules:** `main` protected (require PR, block force-push & deletion). *(Optional: require `app` and `secret-scan` checks; keep `database` optional until `20260909000000_fix_like_counts.sql` is fixed.)*
- [x] **Settings → Code security:** **Secret scanning** and **Push protection** enabled.
- [x] Created `production` GitHub Environment *(Required reviewers unchecked so daily 02:00 UTC backups run unattended)*.
- [x] **2FA** enabled on GitHub.

## 7. Accounts, DNS & Monitoring
- [x] 2FA + offline recovery codes confirmed on GitHub, Vercel, Supabase, Google Cloud, Domain Registrar, Cloudflare, Resend, Zoho Mail.
- [x] Domain registrar lock + auto-renew ON.
- [x] DNS **CAA** record added (`0 issue "letsencrypt.org"`, verified live).
- [ ] Free uptime monitor configured on `https://medbl.et/api/health` (it was set to `www`, which now redirects) → alert `contact@medbl.et`.
- [x] `contact@medbl.et` actively monitored (48h response SLA).

## 8. Final Real-Device, Accessibility & Legal Checks
- [x] Walked main flows on desktop and mobile.
- [x] Reviewed `/privacy` and `/terms`.
- [x] **CHECKPOINT C:** Verified app flows with `Content-Security-Policy-Report-Only` and switched `next.config.ts` to enforcing **`Content-Security-Policy`**.
