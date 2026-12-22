<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/medbl-lockup-horizontal-darktheme.svg" />
    <source media="(prefers-color-scheme: light)" srcset="public/brand/medbl-lockup-horizontal.svg" />
    <img alt="Medbl (መድብል)" src="public/brand/medbl-lockup-horizontal.svg" height="56" />
  </picture>
</p>

<p align="center">
  <strong>A moderated, bilingual Amharic poetry community platform.</strong><br />
  Live at <a href="https://medbl.et">medbl.et</a>
</p>

---

**Medbl (መድብል)** is a community-driven archive for reading, sharing, and preserving Amharic poetry—modeled on [aldiwan.net](https://www.aldiwan.net). Visitors can browse poems by poet or category and search across titles, verses, tags, and poet names. Registered members can favorite poems, submit their own poetry or another poet's work, and track moderation status—all in an interface that switches instantaneously between **Amharic** (default) and **English**.

> **Contributions are welcome — especially from UI/UX designers and frontend developers!** You have full creative freedom to improve the look, feel, layout, colors, and typography (choose whichever fonts and design direction you think make Medbl look its best). See [Contributing](#-contributing) below to get started.

## Features

- **Curated Archive & Search** — Browse poems and poets with sorting, filtering, pagination, and Postgres trigram (`pg_trgm`) / `ILIKE` search across titles, bodies, tags, poet names, and bilingual categories.
- **Real Poet Records & Attribution** — Every published poem is linked to a real poet record (never free-text-only) and carries an explicit attribution status: `verified`, `community`, or `disputed`.
- **Moderated Submissions** — Submit your own poem (linked to your poet profile on `/profile`) or propose another poet's work inline. All submissions go through moderator review before publication.
- **Community Reporting & Audit Trail** — Source provenance is required on every submission. Readers can report disputed content, and moderators can resolve reports, republish, or remove poems while preserving a trigger-based audit trail.
- **Instant Bilingual UI (`am` / `en`)** — Cookie-based `next-intl` localization switches between Amharic and English immediately without a server reload. User-generated content (poems, titles, bios, sources) is never machine-translated.
- **Accounts, Favorites & Privacy** — Minimal email/password and Google OAuth sign-in, favorites (`/favorites`), submission tracking (`/my-submissions`), password recovery, self-service JSON data export, and account deletion on `/profile`.
- **Warm, Mobile-First PWA** — Manuscript-inspired light and dark themes, Noto Sans Ethiopic / Lora / Inter typography, and installable Progressive Web App support.
- **Security by Default** — Strict Supabase Row-Level Security (RLS), `SECURITY DEFINER` RPCs with pinned `search_path`, no `service_role` key in the app, Zod validation mirrored by database `CHECK` constraints and per-user rate/cap triggers, security headers, and optional Cloudflare Turnstile CAPTCHA.

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org) (App Router, Turbopack), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, [shadcn/ui](https://ui.shadcn.com) (Radix), `lucide-react`, `sonner`, `next-themes`
- **Typography:** Noto Sans Ethiopic, Lora, Inter (via `next/font/google`)
- **i18n:** [`next-intl`](https://next-intl.dev) v4 (cookie-based `NEXT_LOCALE`, no URL prefix)
- **Backend & Auth:** [Supabase](https://supabase.com) (Postgres, Auth via `@supabase/ssr`, RLS, `pg_trgm`)
- **Validation & Security:** `zod`, `server-only`, `isbot`, `@marsidev/react-turnstile` (optional), Upstash Redis (optional; falls back to Postgres rate limiting), Sentry (optional)
- **Hosting:** [Vercel](https://vercel.com)

## Getting Started

### Prerequisites

- **Node.js 22** (pinned in `.nvmrc`) and `npm`
- A **Supabase** project (local via Docker + Supabase CLI, or your own dev project)

### Local Setup

1. **Clone and install dependencies**

   ```bash
   git clone https://github.com/salimhabeshawi/medbl.git
   cd medbl
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Set the required variables in `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-publishable-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

   Optional variables (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `NEXT_PUBLIC_SENTRY_DSN`, etc.) gracefully no-op when left unset in local development.

   > **Important:** This app never uses a Supabase `service_role` / `sb_secret_` key. Do not add one to application code or `.env.local`.

3. **Run the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Common Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server (Turbopack) |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Run TypeScript typechecking |
| `node --test tests/security.test.mjs` | Run security unit tests (redirect safety, validation, env, error mapping) |
| `npm run build` | Build the production bundle |
| `supabase test db` | Run pgTAP database RLS & RPC tests (requires Docker + Supabase CLI) |
| `bash scripts/security-smoke.sh https://www.medbl.et` | Run read-only header and endpoint smoke checks |

## Project Structure

```text
app/               Next.js App Router pages, API routes, error boundaries, and metadata
  api/             Health check (/api/health) and hardened poem view tracker
  moderate/        Staff dashboard, submission queue, report queue, and audit log
  poems/           Poem archive and detail views
  poets/           Poet directory and profile pages
components/        UI components (shadcn/ui), forms, navigation, brand logo, i18n helpers
i18n/              next-intl request configuration (cookie-based locale, Addis Ababa timezone)
messages/          Bilingual translation dictionaries (am.json, en.json)
lib/               Supabase clients, env/input validation, rate limiting, safe redirects, logging
supabase/
  migrations/      Additive Postgres schema, RLS, RPC, and security migrations
  tests/           pgTAP security and authorization tests
tests/             Node unit tests
scripts/           Operational and smoke-test scripts
docs/              Security docs, runbooks, incident response, and audit reports
```

## Contributing

Medbl is **open for contribution**—we especially welcome **UI/UX designers and frontend developers** who want to elevate the look, feel, and usability of the platform. Pull requests, redesign proposals, bug reports, accessibility improvements, tests, and translation fixes are all welcome!

### Calling UI/UX Designers & Frontend Developers

Want to make Medbl look even better? You have **full creative freedom** over the visual design:

- **Choose your own fonts:** Feel free to swap or introduce any fonts you think fit best (including better Ethiopic/Amharic pairings and Latin display/body fonts).
- **Rethink the design:** Colors, spacing, typography scale, cards, navigation, motion, landing page layout, and reading experience are all open to improvement or complete redesigns.
- **Only practical considerations:** Keep Amharic (Ethiopic) text legible, maintain good contrast in both light and dark modes, keep layouts responsive/mobile-first, and put theme tokens in CSS variables (`app/globals.css`) so the design stays easy to maintain. If you introduce a new font host or external asset, remember to update the CSP in `next.config.ts`.

### How to Contribute

1. **Read the project guidelines first:** [AGENTS.md](AGENTS.md) is the source of truth for Medbl's architecture, schema, design system, and security invariants.
2. **Pick or open an issue** to discuss larger changes or design ideas before investing lots of time.
3. **Fork the repository and create a branch** from `main` (e.g. `fix/poem-card-spacing` or `feat/keyboard-shortcuts`).
4. **Keep commits small and focused**, with clear commit messages.
5. **Run checks before opening a PR:**

   ```bash
   npm run lint
   npx tsc --noEmit
   node --test tests/security.test.mjs
   npm run build
   ```

6. **Open a Pull Request** describing what changed, why, and how you tested it (include screenshots for UI changes).

### Contribution Guidelines

- **Design & fonts:** The current warm parchment palette (`app/globals.css`) and font pairing (`Noto Sans Ethiopic`, `Lora`, `Inter`) are a starting point, **not a lock-in**. Contributors are free to propose or switch to any fonts, colors, layouts, and visual styles they think look better—just keep colors/tokens in CSS variables, support light/dark mode, keep Amharic text crisp and readable, and build **mobile-first**.
- **UI components & branding:** `shadcn/ui` components are already set up for convenience, and the current brand logo lives in `components/brand/logo.tsx` (feel free to propose visual refreshes as part of a design PR).
- **Translations:** Add every new UI string to both `messages/am.json` and `messages/en.json`. If you are not a fluent Amharic speaker, note newly added Amharic strings in your PR so they can be reviewed by a human.
- **Loading & feedback:** Give interactive buttons a loading state and update matching `loading.tsx` skeletons whenever a page layout changes.
- **Auth stays minimal:** `/login` and `/signup` only collect email and password (plus Google OAuth). Poet profile fields belong exclusively on `/profile`.
- **Database changes:** Add schema changes only as new migration files under `supabase/migrations/`—never edit an already-applied migration. Every new RLS policy or RPC should include a pgTAP test in `supabase/tests/`.
- **Security & secrets:** Never commit `.env*` files, API keys, or real user data. Never introduce a `service_role` key into app code.
- **No scraping / bulk imports:** Do not submit features that scrape or bulk-import poetry from external sites. Preserving source provenance and respecting copyright is core to the project.

### Reporting Security Issues

Please **do not** open public GitHub issues for security vulnerabilities. Report them privately to **contact@medbl.et** (see [docs/SECURITY.md](docs/SECURITY.md) and [`public/.well-known/security.txt`](public/.well-known/security.txt)).

## Documentation

- [AGENTS.md](AGENTS.md) — Architecture, schema, RPC surface, design tokens, and invariants
- [docs/SECURITY.md](docs/SECURITY.md) — Vulnerability disclosure policy
- [docs/security/SECURITY-REPORT.md](docs/security/SECURITY-REPORT.md) — Pre-launch security report & findings summary
- [docs/RUNBOOK.md](docs/RUNBOOK.md) — Operational and recovery procedures
- [docs/INCIDENT-RESPONSE.md](docs/INCIDENT-RESPONSE.md) — Incident handling playbook
- [docs/monitoring.md](docs/monitoring.md) — Health check and uptime monitoring guide

## Contact

Questions, feedback, or takedown/privacy requests: **contact@medbl.et**
