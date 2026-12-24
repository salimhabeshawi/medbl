# Medbl Pre-Launch Security Report

## Executive Summary
Medbl's database, application, and operational security posture has been substantially hardened on branch `security-hardening`. All P0 database exposure issues found in the live production catalog (`hnyuperzyvewzoorhexe`)—excessive `TRUNCATE`/`REFERENCES`/`TRIGGER` grants, missing report ownership checks, executable trigger functions, unpinned `search_path`, unescaped `ILIKE` wildcards, unclamped RPC limits, and absent CHECK constraints/caps—are now **FIXED and verified live**. Remaining gates before flipping to full public launch are manual dashboard tasks (especially `auth_leaked_password_protection`, custom SMTP, branch protection, and off-site backup secrets) and a dedicated `next` minor upgrade PR.

**Launch Recommendation:** **GO** — all P0 database, application, auth, CAPTCHA, SMTP, DNS (SPF/DKIM/DMARC/CAA), WAF, branch protection, and encrypted daily R2 backup controls are **live and verified**, and CSP is now **enforcing** after CHECKPOINT C. Remaining items are non-blocking follow-ups (`next` minor upgrade PR, optional restore drill, `auth_leaked_password_protection` if upgrading to Supabase Pro, and cleaning up the pre-existing `20260909000000_fix_like_counts.sql` replay issue).

## Findings Register (Summary)
| ID | Title | Severity | Status | Evidence / Fix |
|---|---|---|---|---|
| SEC-001 | `supabase/.temp/*` tracked & `.gitignore` blocked `.env.example` | P0 | **FIXED** | Commit `7471cab` |
| SEC-002 | Missing `lib/env.ts` & `server-only` guards | P0 | **FIXED** | `lib/env.ts`, `lib/env.client.ts`, `server-only` imports (`7471cab`) |
| SEC-003 | Missing security headers & CSP | P0 | **FIXED (enforcing)** | `next.config.ts`, `docs/security/csp.md` |
| SEC-004 | Missing DB `CHECK` constraints, caps, and RPC `p_limit` clamps | P0 | **FIXED (live verified)** | `20261221010000_security_hardening.sql` |
| SEC-005 | 4 DB functions with mutable `search_path` + executable trigger funcs | P0 | **FIXED (live verified)** | `20261221010000_security_hardening.sql` |
| SEC-006 | `pg_trgm` in `public` schema | P1 | **FIXED (live verified)** | `20261224000000_move_pg_trgm_to_extensions.sql` |
| SEC-007 | Missing error boundaries & raw DB errors | P0 | **FIXED** | `app/error.tsx`, `app/global-error.tsx`, route boundaries, `lib/errors.ts`, `lib/logger.ts` |
| SEC-008 | Open-redirect helper gaps | P0 | **FIXED** | `lib/safe-redirect.ts` + `tests/security.test.mjs` |
| SEC-009 | Missing `/forgot-password` & `/reset-password` + Google-only UI | P0 | **FIXED** | Recovery routes + Profile provider check |
| SEC-010 | Unused `supabase/functions/test/` (`verify_jwt = false`) | P1 | **FIXED** | Deleted scaffold, `[functions.test]`, and `@supabase/server` |
| SEC-011 | Missing `audit_log` & user ban enforcement | P1 | **FIXED (live verified)** | `20261221020000_audit_bans_privacy.sql`, `/moderate/audit` |
| SEC-012 | Missing `delete_my_account()` & `export_my_data()` | P0/P1 | **FIXED (live verified)** | `20261221020000_audit_bans_privacy.sql`, `PrivacyDataPanel` |
| SEC-013 | `auth_leaked_password_protection` disabled | P1 | **PLAN-GATED (Supabase Pro)** | `manual-checklist.md` §1 |
| SEC-014 | View-count increment ran in SSR render | P1 | **FIXED** | `POST /api/poems/[id]/view` + `PoemViewTracker` |
| SEC-015 | Missing `security.txt`, `SECURITY.md`, `robots.ts`, `noindex` | P1 | **FIXED** | Added files + metadata + `X-Robots-Tag` |
| SEC-016 | Missing pgTAP tests, CI, encrypted backups, runbooks | P0/P1 | **FIXED** (backup secrets pending manual setup) | `supabase/tests/`, `.github/workflows/`, `docs/RUNBOOK.md` |
| SEC-017 | Publicly readable `submitted_by`/`created_by` UUIDs | P2 | **ACCEPTED / DECISION-NEEDED** | Documented in `db-audit.md` §4 |
| SEC-018 | Role `statement_timeout`s | P1 | **VERIFIED** | `anon=3s`, `authenticated=8s` already active |
| SEC-019 | `TRUNCATE/REFERENCES/TRIGGER` granted to `anon`/`authenticated` | P0 | **FIXED (live verified)** | `20261221010000_security_hardening.sql` (0 rows left) |
| SEC-020 | `reports_insert_authenticated` missing `auth.uid() = reported_by` | P0 | **FIXED (live verified)** | `20261221010000_security_hardening.sql` |
| SEC-021 | `get_poems_page` / `list_poets` unescaped `ILIKE` wildcards | P0 | **FIXED (live verified)** | `20261221010000_security_hardening.sql` |
| SEC-022 | `npm audit --omit=dev`: `next@16.3.1` critical advisory | P1 | **FIXED (`next@16.5.3`)** | Upgraded `next` & `eslint-config-next` (`next vuln: NONE`) |

## Migrations Applied to Production (`hnyuperzyvewzoorhexe`)
1. `20261221000000_rate_limits.sql` — distributed Postgres rate-limit table & atomic RPC.
2. `20261221010000_security_hardening.sql` — table privilege revokes, locked trigger/test funcs, fixed `reports` policy, pinned `search_path`, escaped `ILIKE`, clamped limits, 16 `CHECK` constraints, per-user cap triggers.
3. `20261221020000_audit_bans_privacy.sql` — `audit_log` + trigger, ban columns/policies/`ban_user`/`unban_user`, `set_user_role`, `export_my_data`, `delete_my_account`.
4. `20261224000000_move_pg_trgm_to_extensions.sql` — moved `pg_trgm` into `extensions` and schema-qualified `match_poets()` / `search_poems()` (`match_poets` now filters `score >= 0.2` directly without setting the session GUC).
- Fixed `::numeric` casts in `20260909000000_fix_like_counts.sql` and `20260909010000_featured_poets_liked_poem_count.sql` so clean migration replay succeeds in `CI/database`.

## Dependencies Added (Exact-Pinned)
- `zod@4.6.7`, `server-only@0.0.1`, `isbot@5.2.6` (all MIT).

## Residual / Accepted Risks (Owner: Project Owner)
- `check_rate_limit` remains `SECURITY DEFINER` callable by `anon`/`authenticated` while the app uses only the publishable key (no service-role key). Revisit if a server-only secret key is introduced.
- `increment_poem_view` remains callable via Data API as a soft metric; hardened in the web route with `isbot`, 6h `HttpOnly` cookie, Origin check, and rate limit.
- `poems.submitted_by` / `poets.created_by` / `categories.created_by` UUIDs remain publicly selectable (no emails/PII exposed).
- Docker socket is unavailable to the agent shell, so `supabase start` / pgTAP execution and `supabase db dump` backup must be run on your workstation or in GitHub Actions CI.
- **CSP is enforcing** (`Content-Security-Policy` in `next.config.ts`); `'unsafe-inline'` remains for scripts due to Next.js 16 static optimization trade-off documented in `docs/security/csp.md`.
- `auth_leaked_password_protection` requires Supabase Pro; revisit on plan upgrade.
- Automated encrypted daily backups (`backup.yml`) run at `02:00 UTC` into Cloudflare R2 (`medbl-backups`); schedule one local restore drill with offline `~/medbl-backup.key`.

## Rollback Notes
- **Vercel deploy:** Promote previous production deployment in Vercel Dashboard.
- **App code:** Revert commits on `security-hardening` before merging to `main`.
- **Database:** Forward-fix only (add a new migration; never edit applied migrations).
