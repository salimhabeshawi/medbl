# Environment Scoping & Vercel Configuration

## Invariant
Medbl **does not use** a Supabase `service_role` / `sb_secret_` key anywhere in the application runtime (browser or server). All database calls authenticate with the publishable key plus the caller's session JWT, so Postgres RLS and SQL grants remain the authoritative security boundary.

## Environments Matrix

| Variable | Exposure | Local (`.env.local`) | Vercel Preview | Vercel Production | GitHub Actions |
|---|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + Server | Local or staging ref | **Staging ref only** (never prod) | `hnyuperzyvewzoorhexe` (prod) | Dummy value in CI build |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser + Server | Local or staging key | **Staging key only** (never prod) | Production publishable key | Dummy value in CI build |
| `NEXT_PUBLIC_SITE_URL` | Browser + Server | `http://localhost:3000` | Preview URL (optional) | `https://medbl.et` | `https://medbl.et` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Browser + Server | Empty (no-op) | Test site key | Production site key | Empty |
| `UPSTASH_REDIS_REST_URL` | Server-only | Empty (Postgres fallback) | Staging Redis | Production Redis | Empty |
| `UPSTASH_REDIS_REST_TOKEN` | Server-only | Empty (Postgres fallback) | Staging Redis | Production Redis | Empty |
| `RESEND_API_KEY` | Server-only | Empty (no sign-in email) | Empty | Sending-only key scoped to `medbl.et` | Empty |
| `NEXT_PUBLIC_SENTRY_DSN` | Browser + Server | Empty (no-op) | Staging DSN (optional) | Production DSN | Empty |
| `SENTRY_AUTH_TOKEN` | Build-only secret | Empty | Empty | Vercel Production only | Empty |
| `SENTRY_ORG` / `SENTRY_PROJECT` | Build-only config | Empty | Empty | Vercel Production only | Empty |

## Required Vercel Dashboard Controls (Manual)
- Scope every secret strictly to the environment that needs it (never "All Environments" for production credentials).
- **Preview deployments must never connect to production Supabase data.** Create a separate staging project (or keep previews pointing to a non-production project) once ready.
- Enable **Deployment Protection (Vercel Authentication)** on Preview and Development deployments so unpublished builds are not publicly reachable or indexed.
- Keep `https://medbl.et` as the primary production domain with automatic redirect from `www` and `*.vercel.app` alias hosts.
