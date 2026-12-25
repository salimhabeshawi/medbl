# Medbl (መድብል) — Threat Model

> Production URL: `https://medbl.et` · Support: `contact@medbl.et` · Linked DB ref: `hnyuperzyvewzoorhexe` (`PRODUCTION_WITH_BACKUP`)

## 1. Assets
| Asset | Sensitivity | Location | Impact if Compromised |
|---|---|---|---|
| User emails & auth credentials/tokens | High | Supabase Auth (`auth.users`), `sb-*` cookies | Account takeover, phishing, privacy breach |
| Unpublished poem submissions | Medium–High | `public.poem_submissions` | Copyright/pre-publication leak, harassment |
| Poet profile records (`name_am`, `name_en`, `birth_year`, `bio`) | Low–Medium | `public.poets` | Impersonation, defacement |
| Published poem attribution & content integrity | High | `public.poems` | Misattribution, vandalism, copyright liability |
| Moderator / super admin privileges | Critical | `public.profiles.role`, `is_staff()`, `is_super_admin()`, `guard_role_change()` | Full platform takeover, silent mass deletion |
| Moderation / takedown audit trail | High | `public.reports`, planned `public.audit_log` | Loss of legal defense & accountability |
| Platform availability & free-tier quota | High | Vercel Serverless, Supabase Postgres/Auth | DoS, quota exhaustion, site outage |
| Rate-limit & abuse-prevention state | Medium | `public.rate_limits` (live), planned Upstash Redis | Brute force, spam floods |

## 2. Actors
- **Anonymous visitor** — reads public pages, searches, opens poems (`increment_poem_view`), visits `/auth/callback`.
- **Signed-in member** — favorites, submits/edits/cancels own pending submissions, reports/cancels own open reports, edits own poet profile & account settings.
- **Banned member** — authenticated user blocked from creating/editing submissions, reports, favorites.
- **Moderator** — reviews/edits/approves/rejects submissions, manages categories, disputes/republishes/removes reported poems, views audit log & bans members.
- **Super admin** — exactly one account; all moderator powers plus moderator management (`set_moderator`) and stats.
- **Compromised moderator/super admin** — legitimate staff account taken over via stolen session/password.
- **Malicious bot / scraper** — credential stuffing, signup spam, search scraping, view-count inflation, payload flooding.
- **Disgruntled poet / rights holder** — files takedown/dispute requests or submits copyright complaints.
- **Attacker with stolen laptop/token** — abuses persisted session cookies (`sb-*`), `localStorage`, or leaked tokens.

## 3. Entry Points
- **Next.js App Router pages:** `/`, `/home`, `/poems`, `/poems/[id]`, `/poets`, `/poets/[id]`, `/favorites`, `/submit`, `/my-submissions`, `/profile`, `/login`, `/signup`, `/terms`, `/privacy`, `/moderate`, `/moderate/submissions`, `/moderate/reports`, planned `/forgot-password`, `/reset-password`, `/moderate/audit`.
- **Route handlers:** `/auth/callback` (`GET`), planned `/api/health`, planned `/api/poems/[id]/view`.
- **Server Actions (`app/actions.ts` — public POST endpoints):** `login`, `signup`, `signOut`, `toggleFavorite`, `searchPoets`, `searchPoems`, `createCategory`, `updateCategory`, `deleteCategory`, `submitPoem`, `updateMySubmission`, `cancelMySubmission`, `approveSubmission`, `rejectSubmission`, `updateSubmission`, `markReportDisputed`, `republishDisputedPoem`, `removeDisputedPoem`, `reportPoem`, `cancelMyReport`, `savePoetProfile`, `changeEmail`, `changePassword`.
- **Direct Supabase Data API (PostgREST & RPCs):** reachable directly by anyone holding `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, completely bypassing Next.js UI and Server Actions.
- **Supabase Auth endpoints:** `/auth/v1/*` (signup, token, recover, Google OAuth).
- **Email links & OAuth redirects:** confirmation, email-change, password reset, Google OAuth `code` / `next` / `redirect`.
- **Edge/Proxy & hosting:** `proxy.ts` (`lib/supabase/middleware.ts`), Vercel Preview deployments, `supabase/functions/test/` (unused scaffold with `verify_jwt = false`).

## 4. Trust Boundaries
- Browser (untrusted) ↔ Next.js Server / Server Actions / `proxy.ts`
- Browser (untrusted) ↔ Direct Supabase PostgREST / Auth API (publishable key)
- Next.js Server ↔ Supabase Postgres (RLS + `SECURITY DEFINER` RPCs) & Auth
- **Core invariant:** Because the publishable key is intentionally public, the **database itself** (RLS policies, SQL grants, `CHECK` constraints, triggers, and `SECURITY DEFINER` checks) is the primary security boundary—never client UI or `proxy.ts`.

## 5. STRIDE Abuse Cases
| Category | Threat / Abuse Case | Mitigation Strategy |
|---|---|---|
| **S**poofing | Brute-force login, credential stuffing, account enumeration on signup/reset, open-redirect phishing, forged OAuth callback | Turnstile CAPTCHA, per-IP/email rate limits, uniform reset/error messaging, `lib/safe-redirect.ts` with tests |
| **T**ampering | Changing `profiles.role` or `banned_at`, editing approved submissions, inserting directly into `poems`, oversized/control-char payloads directly via PostgREST, mass assignment | RLS + withheld grants + `CHECK` constraints + `BEFORE INSERT` caps + Zod whitelisting |
| **R**epudiation | Moderator silently alters/deletes a poem or changes attribution with no trail | Trigger-based `public.audit_log` (staff read-only, no write grants), restore runbook |
| **I**nformation Disclosure | Reading another user's submissions/favorites/reports/emails, exposing `submitted_by`/`created_by`, leaking stack traces/DB errors, missing CSP, tracked `supabase/.temp/*` | Strict RLS, column exposure review, bilingual `error.tsx`/`global-error.tsx` + `lib/errors.ts`, CSP Report-Only → enforce, `.gitignore` cleanup |
| **D**enial of Service | Expensive `ilike`/trgm queries or huge `p_limit`, spam submissions/reports, unbounded poem bodies, view-count flooding | Rate limiting (Upstash + Postgres fallback), `p_limit` clamping, min query length, `statement_timeout` (anon 3s / auth 8s), DB caps, view cookie/bot filter |
| **E**levation of Privilege | Member calling staff RPCs, member updating own `role`, `SECURITY DEFINER` `search_path` hijacking, `proxy.ts` bypass (CVE-2025-29927 class), unused edge function with `verify_jwt = false` | Server-side DB role checks in every page/action/RPC, pinned `search_path`, `revoke execute from public`, pgTAP + HTTP attack tests |
