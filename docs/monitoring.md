# Monitoring & Alerts

## Health Check Endpoint
- URL: `https://medbl.et/api/health`
- Returns `200 {"status":"ok"}` or `503 {"status":"error"}` with `Cache-Control: no-store`.
- Exposes no versions, hostnames, or database error messages.

## Uptime Monitor Setup (Free)
Configure Better Stack / UptimeRobot / Cron-job to ping `https://medbl.et/api/health` every 5 minutes and alert `contact@medbl.et` after 2 consecutive failures.

## Structured Security Events (`lib/logger.ts`)
Emits JSON logs with SHA-256 hashed actor/target IDs (zero PII) for:
- `auth_login_failed`
- `auth_password_reset_requested`
- `rate_limit_hit`
- `account_deleted`
- `server_error`

## Vercel WAF Custom Rules (Hobby allows 3 free rules)
1. Rate-limit `/api/*` (e.g., 60 req/min/IP).
2. Challenge or block obvious scanner paths (`/.env`, `/wp-admin`, `/wp-login.php`, `/.git`).
3. Rate-limit POSTs to `/login`, `/signup`, and `/forgot-password`.
