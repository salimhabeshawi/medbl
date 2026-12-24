# Content Security Policy (CSP) Notes

## Current Mode: `Content-Security-Policy` (Enforcing)
Configured in `next.config.ts`. Switched from `Content-Security-Policy-Report-Only` to enforcing mode at **CHECKPOINT C** after verifying the live site with zero unexpected external origins and zero blocking reports.

## Policy Directives
- `default-src 'self'`
- `script-src 'self' 'unsafe-inline'` *(plus `https://challenges.cloudflare.com` only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set)*
- `style-src 'self' 'unsafe-inline'` *(needed by Tailwind/Radix inline style attributes)*
- `img-src 'self' data: blob: <supabase-origin>`
- `font-src 'self' data:` *(fonts are self-hosted via `next/font/google`)*
- `connect-src 'self' <supabase-origin> wss://<supabase-host>` *(plus Turnstile & Sentry origins only when configured)*
- `frame-src 'self'` *(plus Turnstile origin when configured)*
- `frame-ancestors 'none'`
- `object-src 'none'`
- `base-uri 'self'`
- `form-action 'self'`
- `upgrade-insecure-requests`

## Why `'unsafe-inline'` Remains for Scripts Today
Next.js 16 injects inline hydration/flight scripts and `RootLayout` includes a tiny inline `document.documentElement.classList.add('js')` script. Switching to strict per-request nonces requires dynamic rendering on **every** page (which disables static optimization for `/`, `/terms`, and `/privacy`) and threading `x-nonce` through `proxy.ts`.

## Verified at CHECKPOINT C
Exercised on `https://www.medbl.et` across:
- `/` landing page, `/home`, `/poems`, `/poets`
- Email login/signup & Google OAuth callback
- Language toggle (`አማ | EN`) and theme toggle (`Light` / `Dark` / `Device`)
- PWA install prompt
- Poem submission, editing, reporting, and moderation queues
