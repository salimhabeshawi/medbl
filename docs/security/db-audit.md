# Database Security Audit (`hnyuperzyvewzoorhexe`)

> Audited live via read-only `supabase db query --linked` catalog queries on 2026-12-21.
> Migration prepared (NOT yet pushed — awaiting CHECKPOINT B): `supabase/migrations/20261221010000_security_hardening.sql`.

## 1. Tables & RLS Status (Before)
All 8 tables in `public` have RLS **enabled**: `categories`, `favorites`, `poem_submissions`, `poems`, `poets`, `profiles`, `rate_limits`, `reports`.

## 2. Critical / High Findings Found in Live Catalog
| Finding | Evidence (Live Catalog) | Severity | Fix in `20261221010000_security_hardening.sql` |
|---|---|---|---|
| `TRUNCATE, REFERENCES, TRIGGER` granted to `anon` and `authenticated` on all 7 core tables | `information_schema.role_table_grants` | **P0** | Revoked + `ALTER DEFAULT PRIVILEGES` |
| `reports_insert_authenticated` used deprecated `auth.role() = 'authenticated'::text` with **no** `reported_by = auth.uid()` ownership check | `pg_policies` | **P0** | Replaced with `TO authenticated WITH CHECK ((select auth.uid()) = reported_by)` |
| `handle_new_user()`, `rls_auto_enable()`, `test_round_numeric()` executable by `anon` & `authenticated` | `pg_proc` / `has_function_privilege` | **P0** | `REVOKE ALL ... FROM public, anon, authenticated` |
| `get_adjacent_poems`, `get_recommended_same_category`, `get_recommended_same_poet`, `test_round_numeric` had `UNPINNED` `search_path` | `pg_proc.proconfig` + advisor `0011` | **P0** | Pinned `search_path = public, pg_temp` |
| `get_poems_page` & `list_poets` did not escape `%`, `_`, `\` in `ILIKE` | `pg_get_functiondef` | **P0** | Added escape helper CTE + `ESCAPE E'\\'` |
| `get_recommended_same_category` & `get_recommended_same_poet` had no `p_limit` clamp | `pg_get_functiondef` | **P0** | Clamped `greatest(1, least(coalesce(p_limit, 3), 24))` |
| Zero DB `CHECK` constraints or per-user insert caps | Catalog + offender check (0 offenders across all 23 checks!) | **P0** | Added `valid_tags()`, 16 `CHECK` constraints, `enforce_submission_caps()`, `enforce_report_caps()` |

## 3. Verified Good Controls (No Change Needed)
- `poems` has **no `INSERT` grant** for `anon` or `authenticated` (verified live).
- `rate_limits` has **zero grants** to `anon`/`authenticated` and RLS enabled.
- `profiles_update_own` enforces `((auth.uid() = id) AND (role = get_my_role()))`.
- Zero views in `public` (no `security_invoker` risk).
- Role timeouts already configured: `anon` → `statement_timeout=3s`, `authenticated` → `statement_timeout=8s`.
- All `auth.users` FKs match privacy lifecycle: `profiles`, `poem_submissions.submitted_by`, `favorites` → `ON DELETE CASCADE`; `poems.submitted_by`, `poets.created_by`, `reports.reported_by`, `reports.resolved_by`, `poem_submissions.reviewed_by`, `categories.created_by` → `ON DELETE SET NULL`.

## 4. Column Exposure Report (No Change Yet — Options & Recommendation)
Columns readable by `anon` via PostgREST that contain internal user UUIDs:
- `poems.submitted_by` (nullable UUID)
- `poets.created_by` (nullable UUID)
- `categories.created_by` (nullable UUID)

*Options:*
1. **Column-level `REVOKE SELECT (submitted_by, created_by)` from `anon, authenticated`** (simplest, zero query breakage if UI doesn't select them — requires checking every `.select("*")`!).
2. **Public views with `security_invoker = false`** omitting user UUIDs.
3. **Accept risk** (UUIDs alone do not expose emails or PII; low risk).

*Recommendation:* Option 1 after auditing all `.select()` calls (planned as a follow-up PR; low P2 risk since no emails/PII are exposed).

## 5. Decisions Needed
1. **`pg_trgm` in `public` schema:** Moving `pg_trgm` to `extensions` requires updating `search_path` on all search/fuzzy RPCs and testing search thoroughly. Recommend doing this on a local Docker stack first (`ALTER EXTENSION pg_trgm SET SCHEMA extensions;`).
2. **Unused `public.test_round_numeric()` function:** Left in place (locked down from `anon`/`authenticated` and `search_path` pinned) because dropping objects requires explicit approval. Confirm if we should `DROP FUNCTION public.test_round_numeric()`.
3. **`check_rate_limit` `SECURITY DEFINER` executable by `anon`/`authenticated`:** Expected today because `.env.local` has only the publishable key (no `SUPABASE_SERVICE_ROLE_KEY`). Revisit if a server-only secret key is ever introduced.
4. **Backup note:** Docker socket permission denied in this agent shell, so `supabase db dump` could not run directly here (`pg_dump` is installed at `/usr/bin/pg_dump`). Please run your backup locally before approving push!
