# Dependency & Supply-Chain Audit

## Production Audit (`npm audit --omit=dev`) — 2026-12-21
Summary: **22 vulnerabilities** (9 moderate, 10 high, 3 critical).

### Notable Advisories
- **`next` (`16.5.3`)**: Upgraded from `16.3.1` — `npm audit --omit=dev` now reports **no `next` advisories** (`21` total transitive advisories remaining: `10` moderate, `9` high, `2` critical).
- **`sharp` (`<=0.35.5-rc.1`)**, **`undici`**, **`body-parser`**, **`source-map-js`**, **`systeminformation`**, **`cross-spawn`**, **`proxy-addr`**: Transitive dependencies pulled largely by CLI tooling (`shadcn`, `@modelcontextprotocol/sdk`, `next`).
- **`zod` (`<4.6.6`)**: Nested copy inside `shadcn/node_modules/zod` (our direct app dependency is already exact-pinned at **`zod@4.6.7`**).
- **Action rule:** Do **not** run `npm audit fix --force`. Apply safe lockfile updates via Dependabot (`.github/dependabot.yml`) after review.

## Packages Added in Hardening Branch (Exact-Pinned)
- `zod@4.6.7` (MIT) — runtime validation for env & server actions.
- `server-only@0.0.1` (MIT) — compile-time server/client boundary guard.
- `isbot@5.2.6` (MIT) — bot filtering on `POST /api/poems/[id]/view`.

## Install Scripts Warning (`npm install-scripts ls`)
3 packages have install scripts not yet covered by an allow list:
- `@parcel/watcher@2.6.0` (native file-watcher rebuild — dev/tooling only)
- `@swc/core@1.16.2` (Next.js compiler binary check — legitimately needed)
- `unrs-resolver@1.12.2` (ESLint resolver binary check — legitimately needed)

Recommendation: review with `npm install-scripts ls` on your workstation and explicitly approve only `@swc/core` and `unrs-resolver` (and `@parcel/watcher` if used locally by your OS).

## Cleaned Up (Removed)
- `supabase/functions/test/` scaffold and `[functions.test]` in `supabase/config.toml` — removed.
- `@supabase/server` (`package.json`) — uninstalled (only used by `supabase/functions/test/index.ts`).

## Potentially Unused Items (Left for Review, Not Deleted)
- `public.test_round_numeric()` DB function (now locked down from `anon`/`authenticated` with pinned `search_path`).
