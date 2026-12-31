# AGENTS.md — medbl

Amharic poetry community platform, modeled on aldiwan.net. This file is
context for any AI coding agent working in this repo. Follow it exactly —
do not substitute simpler defaults for the rules below, even if they'd be
faster to implement. This file supersedes any earlier version — it
reflects the CURRENT state of the app, not the original plan.

## Project summary

A site where:

- Visitors browse poems by poet or category, and search across titles,
  bodies, tags, poet names, and category names.
- Registered users can favorite poems, submit poems, and track their own
  submissions' review status.
- Registered users submit poems — either their OWN poems (they are the
  poet) or another poet's poem.
- Every poem is always linked to a real poet record — never a free-text
  name with no backing record.
- Poets are either: (a) linked to a user's own profile when they fill in
  their poet details on `/profile`, or (b) proposed inline during poem
  submission and created by a moderator on approval.
- All community-submitted poems are moderated before becoming public.
  A poem being self-linked to the submitter's own poet record does NOT
  mean auto-publish — it still goes through the same moderation queue.
- The UI is fully bilingual (Amharic default, English opt-in). Category
  names are bilingual in the database; user-generated content is never
  translated.

## Tech stack (do not deviate)

- Frontend: Next.js 16 (App Router, Turbopack dev), TypeScript, Tailwind
  CSS v4
- UI components: shadcn/ui (Radix-based), lucide-react icons, sonner
  toasts, next-themes (light/dark toggle)
- Backend: Supabase (Postgres + Auth + Storage), free tier
- Hosting: Vercel (frontend), Supabase (backend) — both free tier, live
  in production
- Fonts: Lora and Inter via next/font/google; Noto Sans Ethiopic via
  next/font/local from a cut-down file (`app/fonts/README.md`). Variables are set
  in the root layout (`app/[locale]/layout.tsx`) — do not override per-component
- Search: Postgres (normalized text, tsvector `simple`, pg_trgm) via the
  `search_poems()` RPC — no external search service
- i18n: next-intl v4 (cookie-based locale, no URL routing) — see the
  "Internationalization" section below
- PWA: installable (app/manifest.ts + install prompt component), with offline
  reading of saved poems (see "Offline and saved poems")
- Auth: Supabase Auth via @supabase/ssr (email/password + Google OAuth),
  with browser + server client utilities and session-refresh middleware
  already in place

## Design system

Current visual direction (a **baseline**, not a lock-in — contributors,
UI/UX designers, and frontend developers are welcome to propose new
palettes, layouts, and whichever fonts make Medbl look its best, as long
as Amharic/Ethiopic legibility, light/dark contrast, mobile-first
responsiveness, and CSS-variable theming are preserved). When extending
the current UI without a redesign, use these tokens rather than
shadcn's default gray theme:

**Colors** (define as CSS variables in globals.css, wired into
Tailwind/shadcn theme config — do not hardcode hex values inline in
components):

- Background: `#FBF3E6` (warm parchment cream)
- Foreground/text: `#2E2018` (deep coffee brown)
- Primary: `#B5651D` (burnt terracotta/ochre) — primary buttons, links,
  active nav states
- Secondary: `#5B6B3F` (muted olive green) — secondary actions, badges
  (e.g. "verified" attribution badge)
- Muted/border: `#D9C7AC` (warm tan)
- Destructive: `#8B3A3A` (muted brick red) — reject/delete/report
  actions, error states, the "disputed" tag

**Typography:**

- Amharic text: **Noto Sans Ethiopic** (configured as `--font-noto-ethiopic`) — always used for any Amharic content,
  never overridden per-component.
- Latin headings: **Lora** (serif, `--font-lora`)
- Latin body/UI text: **Inter** (sans, `--font-inter`)

**Layout principle: mobile-first.** Write base (unprefixed) Tailwind
classes for the smallest viewport first, then layer on `sm:`/`md:`/
`lg:` overrides for larger screens — never the reverse. Navigation uses
a hamburger menu (shadcn `Sheet` component) below the `md` breakpoint,
switching to a horizontal nav bar at `md` and above.

**Page frame:** every public page uses `components/page-shell.tsx`: `PageShell` (widths
`list`, `page`, `text`), `PageHeader` (title, short text, at most one action, no label above
the title), `PageSection`, and `AuthCard` for sign-in pages. Never set a page's width, outer
spacing, or heading size by hand. Icons that are only decoration get no circle, and what
cannot be clicked must not look like a button. Buttons and fields are at least 44px high on
phones (`max-md:min-h-11` in `components/ui/`). The landing page keeps its own layout.

**Launch bar** (`components/launch-bar.tsx`): the invitation above the header while Medbl is
new. The X hides it for good on that device (`localStorage`, read in `<head>`). It is missing
on sign-in pages, `/submit`, `/saved`, `/offline`, and the dashboard. `LAUNCH_BAR` in
`lib/launch-bar.ts` retires it. The footer shows only social accounts that exist.

**Filters of a personal list** (`/favorites`, `/my-submissions`) are in `ListFilters`: a small
panel under its button, on phones one that slides up from the bottom, never a full-height
sidebar. Beside a search field (`toolbar`) the button is only an icon on phones, and the
field takes the rest of the line.

**Dashboard frame** (`/moderate`): a screen of its own with `components/dashboard/`.
`DashboardShell` has the coffee menu (a `Sheet` below `lg`) and marks the page with
`data-dashboard`, which hides the public header and footer in CSS; 404 and "not authorized"
keep them. Pages use `DashboardHeader`, `Panel` for one thing to decide (the decision in
`PanelFooter`), `PanelList` with `PanelRow` for lists, and `FilterBar`. Headings use Inter.
No back links: the menu replaces them. A new page needs an entry in `DashboardMenu`.

**Cards** always sit in `CardGrid` (`components/card-grid.tsx`), also while loading. A card
is as tall as its text, never stretched to its row, and the next ones close up below it in
the same column, so the order still reads from left to right.

**Component library usage:** use shadcn/ui components (Button, Input,
Textarea, Label, Card, Dialog, Sheet, DropdownMenu, Avatar, Badge, Tabs,
Select, Alert, Skeleton, Separator, Sonner for toasts) rather than
hand-rolled equivalents, so the app stays visually consistent as new
features are added. Install additional shadcn components as needed
rather than building custom versions of things shadcn already provides.

## Branding

- Brand assets live in `app/` for favicon/icon/apple-icon/opengraph/twitter images, `public/icons/` for PWA icons, and `public/brand/` for in-site logos.
- The in-site logo must always be rendered through `components/brand/logo.tsx`; never re-type the wordmark or use ad hoc logo images.
- Brand assets must not be edited by hand; they come from the brand kit's master vector.
- Use the existing Design system palette: parchment `#FBF3E6`, coffee brown `#2E2018`, terracotta `#B5651D`, olive `#5B6B3F`, and warm tan `#D9C7AC`; use Lora for headings, Inter for body/UI text, and Noto Sans Ethiopic for Amharic.

## Signup / login — keep these simple, always

Signup and login collect ONLY email and password (plus the Google OAuth
option as an alternative sign-in method — this doesn't count as "adding
a field", it's a separate button). Do not add poet fields, profile
fields, or any other input fields to signup or login, ever. Anything
related to "who is this user as a poet" belongs exclusively on
`/profile`, filled in after signup, only if and when the user actually
wants to submit their own poem.

Every password in the app is typed in `PasswordInput`, which has the eye to show it. Where
a new one is chosen (sign-up, reset, `/profile`) it sits in `PasswordField`: once it is used
it shows a strength bar and the rules, each ticked when met. Never show these on login.
`/forgot-password` turns into "Check your email" once the link is sent (`ForgotPasswordCard`).
`NewPasswordFields` (reset and `/profile`) asks twice and says whether both match. The rules live in `lib/password.ts` and repeat the live
Supabase Auth settings; change both together. A new password is not sent until
all are met. The Amharic drafts in `Password` need native review.

The `handle_new_user()` trigger on `auth.users` only creates a
`profiles` row (`role` default `member`, `poet_id` null). It fires
identically regardless of sign-in method (email/password or Google).
Do not change this.

**Links in emails** go to `/auth/confirm`, which checks them on the server, so they work in
every browser. The texts are in `supabase/templates/` and are pasted by hand into Supabase
(Authentication → Emails); change both together. A reset request that sent nothing must say
so, except when that would show whether an address has an account.

**Account emails** (`lib/account-emails.ts`): `sendSignInEmail()`, called by `login()`, `/auth/confirm`, and
`/auth/callback`, tells the owner about a sign-in, except someone who joined minutes ago
(`justJoined()`) or opened a reset link. The whole site sends at most 30 a day
(`signInEmail` in `lib/rate-limit.ts`), because Resend's free plan stops at 100 emails and
confirmations need them. `sendPasswordChangedEmail()`, called by `changePassword()` and
`completePasswordReset()`, is always sent. Any new path must call them too. It uses the Resend HTTP
API with the server-only `RESEND_API_KEY` (unset = no email), runs in `after()`,
and must never delay or break signing in. It contains the time only, never an IP
address or device. The privacy policy describes this; change both together. The
Amharic drafts in `SignInEmail`, `PasswordEmail`, and the privacy policy need native review.

## Internationalization (next-intl)

- Locales: `am` (default) and `en`. The active locale is stored ONLY in
  the `NEXT_LOCALE` cookie — there is NEVER a locale prefix in a public URL.
  Inside the app, pages live under `app/[locale]/`: `proxy.ts` rewrites `/poems` to
  `/am/poems` or `/en/poems` from the cookie, so stored pages exist once per
  language. A request for `/am/…` or `/en/…` redirects (308) to the plain address.
  Without a cookie (crawlers) the page is Amharic.
- `i18n/request.ts` (`getRequestConfig`) takes the locale from the route segment and
  loads the matching dictionary. Never read cookies in a public page or in the root
  layout: that would stop the page from being stored. It also sets
  a global `timeZone: "Africa/Addis_Ababa"` so date/time formatting is
  deterministic between server and client.
- `next.config.ts` wires this up via `createNextIntlPlugin("./i18n/request.ts")`.
- next-intl's own routing middleware is not used.
- A `LanguageToggle` in the header flips the cookie and refreshes.
- Category labels use the selected UI locale with fallback to the other
  non-null name. User-generated content is never translated: poem titles,
  bodies, tags, poet names and bios, sources, rejection reasons, and report
  reasons are displayed exactly as stored.

## Data model (current)

Enums: `user_role`, `request_status`, `attribution_status`,
`report_status`. Helper SQL functions `get_my_role()`, `is_staff()`,
`is_admin()` (security definer) are used by RLS policies throughout.
`is_super_admin()` guards moderator management and stats; `is_staff()` includes
the super admin. `is_admin()` is deprecated.

### `profiles`

One row per Supabase Auth user, created automatically via the
`handle_new_user()` trigger on `auth.users` insert. An `updated_at`
maintenance trigger (`set_updated_at`) keeps `updated_at` current.

- `id` (= auth.users.id)
- `role`: `member` | `moderator` | `super_admin`, default `member`. Exactly one
  `super_admin` exists (unique index). The enum still holds the retired value
  `admin`; never assign it. Roles change ONLY through audited functions: the
  `guard_role_change()` trigger rejects any other change made with a user
  session. Assigning the super admin: `docs/runbook-super-admin.md`
- `poet_id` (nullable FK to `poets`, unique, `on delete set null`) —
  this user's own linked poet record. Null until the user fills in and
  saves their poet details on `/profile` (see below).
- `created_at`, `updated_at`

### `poets`

Registry of poets. A poet row can originate from three paths:

1. Seeded/created directly by an admin/moderator.
2. Created via `upsert_my_poet_profile()` when a user saves their poet
   details on `/profile` (`created_by` = that user, `verified` = false).
3. Created by a moderator on approval of a poem submission that
   proposed a new poet (`created_by` = the submitter, `verified` =
   false).

- `id`
- `slug` (unique; see "Search engines")
- `name_am` (Amharic name, required)
- `name_en` (transliteration, optional)
- `bio`
- `birth_year` (nullable integer; both the profile form and
  `upsert_my_poet_profile()` handle only birth year, no death year. Stored as
  a Gregorian year even though the UI collects and displays it as an Ethiopian
  year via the EC+8/GC-8 approximation)
- `verified` (bool) — only set true by a moderator/admin action
  Shown as `VerifiedBadge`, a blue star with a tick after the poet's name (cards,
  poet page, poem page), never as a text tag. The "verified" tag on poems is about
  attribution and is separate. A verified poet who changes their name loses the star and
  gets `reverify_since`, until a moderator verifies them again on `/moderate/poets`.
- `created_by` (user id, nullable)
- `created_at`
- GIN trigram indexes on `name_am` and `name_en` for fuzzy matching
  (used by `match_poets()` and search).

### `poem_submissions`

Where all new poems land first. Nothing here is public until approved.

- `id`
- `submitted_by` (user id)
- `poet_id` (nullable FK to `poets`) — set when the poem is linked to
  an existing poet (including the submitter's own linked poet record
  for "this is my poem" submissions)
- `proposed_poet_name_am`, `proposed_poet_name_en`, `proposed_poet_bio`
  (nullable) — set instead of `poet_id` when the submitter is proposing
  a brand-new poet inline as part of this submission (only used on the
  "another poet's poem" path — never on the "my own poem" path)
- Exactly one of `poet_id` or `proposed_poet_name_am` must be set —
  enforced by a check constraint (`poem_submissions_poet_xor`)
- `title`, `body`, `tags`
- `category_id` (FK to `categories`, NOT NULL) — mandatory on every
  submission. The submit form (both the "my own poem" and "another
  poet's poem" paths) blocks submission with an inline validation
  message when no category is chosen, and `submitPoem()` re-checks it
  server-side. Submissions that predated the categories feature were
  backfilled onto the `Uncategorized` / `ያልተመደበ` fallback category
  before the constraint was applied (migration
  `20260926000000_submission_category_required.sql`). `poems.category_id`
  deliberately stays nullable — historical published poems may predate
  categories and there is no retroactive fix for the archive.
- `source` (required — provenance of the poem; also doubles as
  provenance for a proposed poet, if applicable)
- `status`: `pending` | `approved` | `rejected`
- `reviewed_by`, `rejection_reason` (nullable)
- `published_poem_id` (nullable FK to `poems`; set when approval creates the
  published poem, `on delete set null`)
- `created_at`

### `poems`

Public, published poems only. Rows are created EXCLUSIVELY by the
`approve_poem_submission()` function — there is no INSERT grant for
`anon`/`authenticated` on this table, not even gated by a policy; the
grant itself is withheld.

- `id`
- `poem_number` (integer, not null, unique) — system-assigned sequential
  number displayed as "#N" on poem cards and the poem page. Backed by the
  dedicated sequence `poems_poem_number_seq` (column default `nextval`), so
  every INSERT — which only happens via `approve_poem_submission()` — gets
  the next number automatically, in approval/publish order. Existing rows
  were backfilled by `created_at asc, id asc`; the sequence was then
  advanced past the max. Never included in any client INSERT/UPDATE payload
  and never editable by users or moderators.
- `slug` (unique with the number in the address; see "Search engines")
- `canonical_poem_id` (nullable FK to `poems`) — set by a moderator when this poem is
  a copy of an older one. Copies stay readable, name the original as canonical, and
  are left out of sitemaps
- `poet_id` (FK to `poets`, required)
- `title`, `body`, `tags`
- `category_id` (nullable FK to `categories`)
- `attribution_status`: `verified` | `community` | `disputed`
- `source`, `submitted_by` (nullable)
- `created_at`
- `view_count` (integer, not null, default 0) — how many times the poem's
  detail page has been opened. Incremented by exactly one per server request
  of `/poems/[id]` through the security-definer RPC
  `increment_poem_view(p_poem_id)` (callable by anonymous visitors — no
  authorization check on purpose, since poem pages are public; no-ops on
  unknown ids; a refresh counts again — no dedup by design). Never
  incremented when a poem only appears in a list/card context. Reading is a
  plain column select (covered by the existing public SELECT policy); the
  RPC is the ONLY write path — no direct UPDATE grant for
  anon/authenticated. `get_featured_poems` returns it for featured cards.
- GIN trigram indexes on `title` and `body` for search.

### `categories` (bilingual registry)

- `id` (uuid primary key, default `gen_random_uuid()`)
- `name_en` (text, unique, not null)
- `name_am` (nullable text)
- `slug` (unique) and `description_am` (nullable introduction on the category page),
  changed only through `set_category_seo()`
- `created_by` (nullable auth user id), `created_at`
- Seeded with seven bilingual categories: Love/ፍቅር, Culture/ባህል,
  Nature/ተፈጥሮ, Spirituality/መንፈሳዊነት, Society/ህብረተሰብ,
  History/ታሪክ, Contemporary/ዘመናዊ.
- `poems.category_id` and `poem_submissions.category_id` are nullable
  FKs to `categories.id` (`on delete set null`). The original plain-text
  `category` columns were dropped after backfilling (the backfill fails
  loudly on unmatched values rather than discarding them).
- Deleting a category is done exclusively through the security-definer
  `delete_category(p_category_id)`, which refuses while any poem or
  submission still references the category.

### `favorites`

- `id`, `user_id`, `poem_id`, `created_at`
- unique (`user_id`, `poem_id`)

### `reports`

- `id`, `poem_id`, `reported_by` (nullable), `reason`
- `status`: `open` | `resolved`
- `resolved_by` (nullable), `created_at`
- `former_attribution_status` (nullable) — remembers the pre-dispute
  tag so "Republish" can restore it exactly
- Partial unique index `reports_open_poem_reporter_key` on
  (`poem_id`, `reported_by`) WHERE `status = 'open'` — at most one open
  report per poem per reporter; a resolved report never blocks a
  legitimate re-report.

### `removed_poems` and `removed_favorites`

A removed poem LEAVES `poems`, so no query, search, sitemap, or image can show it. Never
add a "removed" mark to `poems` instead. `removed_poems` keeps a private `snapshot` for 30
days (poem, reports, daily counters, copies); then `purge_removed_poems()`, a nightly
`pg_cron` job, erases it and the text in `audit_log`, and only number, title, and poet
stay. `removed_favorites` holds who had liked it. Clients have no grants on either: only
the functions below reach them. `title` is null for untitled poems (their first line is
poem text) and when a moderator hid it. A new column on `poems` is carried along by
itself; a new table that references `poems` must be added to `remove_poem()` and
`restore_poem()`.

### `poem_fingerprints` and `repeat_pairs`

How repeated poems are found. `word_groups()` cuts a text into overlapping groups of three
words after `normalize_amharic()` and stores each as a number; triggers keep one row per
published poem, submission, and removed poem. `matching_texts()` compares in both
directions: `same`, `part` (of a longer poem), `longer` (contains the published one),
`overlap`; `similar` is a letter comparison for heavily misspelled texts. `repeat_pairs`
holds published poems that look alike and remembers "Different poems". Clients have no
grants on either. Nothing is ever blocked or rejected automatically: folk poems share
lines honestly, so people decide. A removed poem's numbers outlive its text, so that it is
recognised if sent again; `erase_removed_poem()` deletes them too.
`poem_submissions.repeat_of_poem_id` is the poem a submission repeated or completed.

### Usage counters

`poem_view_daily`, `poem_share_daily`, `user_activity_daily`, and
`poem_view_hourly` hold daily or hourly totals for the stats dashboard, by
Addis Ababa day. RLS is on and clients have no grants: only
`increment_poem_view()`, `record_poem_share()`, and `touch_user_activity()`
write, and only `stats_*` functions read them. One exception: `list_public_poems()`
orders "most viewed this month" by `poem_view_daily`, and returns no daily figures. NEVER store an IP address, user
agent, tracking cookie, or per-visit row. The privacy policy describes these
counters; change both together.

`poem_submissions.reviewed_at` and `reports.resolved_at` are stamped by
triggers, which ignore values sent by clients.

### Removed: `poet_requests`

This table existed early on as a standalone "request a new poet"
feature, decoupled from poem submission. It has been REMOVED. Do not
recreate it. Proposing a new poet only happens inline as part of a poem
submission (another-poet path), or via a user linking their own poet
profile on `/profile`.

## Database functions (RPC surface)

All security-definer functions carry an explicit authorization check
inside and are revoked from `public` / granted to specific roles.

- `normalize_amharic(text)` — the ONLY definition of which spellings are equal
  (`docs/amharic-normalization.md`); `compact_amharic` and `first_fidel` build on it.
  Never repeat the mapping in TypeScript or elsewhere.
- `search_poems(p_query, p_limit, p_offset, p_category_id)` — published poems by title,
  line, phrase, poet, or near match, best first, with the matching lines marked. The
  total stops at 1,000. Public.
- `search_poets(p_query, p_limit, p_published_only, p_near)` — poets by name in either
  script and any order, forgiving small mistakes. Public. Helpers: `amharic_skeleton`,
  `near_names`, `name_query_words`. How it all works: `docs/search.md`.
- `search_directory` (poets and categories), `list_public_poems`, `list_public_poets`,
  `list_public_categories`, `browse_letters`, `get_related_poets`,
  `sitemap_entries` — public listings of published content.
- `set_poet_slug`, `set_category_seo`, `mark_poem_duplicate` — staff-only. There is no
  screen for a poet's slug yet.
- `browse_line_endings()`, `list_poems_by_line_ending(p_letter, p_limit, p_offset)` —
  poems by the letter their lines end with (rhyme). Public. They read
  `poem_line_endings`, which a trigger fills and clients cannot touch.
- `get_featured_poems(p_limit)` — most-favorited non-disputed poems
  with favorite counts. Public.
- `get_poem_favorite_counts(p_poem_ids uuid[])` — per-poem favorite
  counts for cards (input ids are deduplicated to avoid double
  counting). Public.
- `get_featured_poets(p_limit)` — ranked poets: poem output + total
  likes, log-scaled (40/60 weights), plus `liked_poem_count` (poems
  with ≥ 1 favorite) and `avg_likes_per_poem` (a raw
  `favorite_count / poem_count` average, e.g. 3.2). Disputed poems
  are INCLUDED in `poem_count`, `favorite_count` and
  `liked_poem_count` — and therefore in the ranking's inputs — because
  disputed poems stay publicly visible (see "Disputed poems").
  `avg_likes_per_poem` is NULL unless the poet has at least
  `v_avg_likes_min_poems` poems (currently 2, an easily adjusted
  constant inside the function); that threshold gates only this stat,
  never `featured_score` and never whether a poet appears in the
  list. Public.
- `approve_poem_submission(p_submission_id, p_attribution_status,
  p_poet_id)` — staff-only; resolves the poet (explicit choice →
  proposed new poet → submission's own poet_id), inserts into `poems`
  (copying `category_id`), marks the submission approved. Locks the row, so
  two moderators cannot publish one submission twice.
- `remove_poem(p_poem_id, p_reason, p_hide_title)`, `restore_poem`, `erase_removed_poem`,
  `list_removed_poems`, `ban_member(p_user_id, p_reason, p_remove_poems)`,
  `unban_member(p_user_id, p_restore_poems)`, `list_banned_members` — staff-only.
  Restoring gives back the same id, number, address, reads, likes, and reports.
- `resolve_report` (close a false report), `republish_poem` (ends a dispute and closes all
  reports of the poem), `update_published_poem` (number and address stay),
  `list_poets_for_staff`, `update_poet`, `set_poet_verified`, `merge_poets(p_keep_id,
  p_duplicate_id)`, `remove_member_poems` (someone already banned), `list_audit_log` (names,
  never emails) — staff-only. Folk poetry can be neither edited nor joined. A ban also
  rejects waiting submissions with the reason `account-banned` (`BANNED_REASON`), which the
  page translates.
- `check_repeats(p_body)` — signed-in members; published poems only. It must never say that
  a text waits, was rejected, or was removed.
- `find_repeats(p_submission_id)`, `repeats_in_queue`, `compare_with`, `reject_as_repeat`,
  `complete_poem` (a longer text for a published poem; number, address, likes, and reads
  stay), `list_repeat_pairs`, `dismiss_repeats`, `count_repeats` — staff-only.
- `my_removed_favorites`, `clear_removed_favorite`, `my_removed_submissions` — the
  caller's own rows. Only the submitter gets the reason.
- `upsert_my_poet_profile(p_name_am, p_name_en, p_birth_year, p_bio)` —
  authenticated users; updates the poet record linked on the caller's
  `profiles.poet_id`, or creates and links a new one. NEVER look the record up
  by `created_by`: approval stores the submitter there for poets they proposed,
  so that would overwrite another poet. Self-heals a missing profiles row.
- `match_poets(p_name)` — top-3 existing poets similar to a proposed
  name (pg_trgm, session similarity threshold lowered to 0.2 for the
  lookup). Staff use.
- `has_open_report(p_poem_id)` — narrow security-definer answer to
  "has the caller already open-reported this poem?" (members cannot
  select from `reports` directly). Authenticated only.
- `delete_category(p_category_id)` — staff-only; refuses while the
  category is still referenced by a poem or submission.
- `update_category(p_category_id, p_name_am, p_name_en)` — staff-only;
  updates a category's bilingual names through an authorized RPC.
- `get_moderation_pending_counts()` — staff-only; returns one row of
  two `bigint` totals (`pending_submissions`, `open_reports`) for the
  header's notification dot. The body is gated on `where
  public.is_staff()`, so a non-staff caller gets ZERO ROWS rather than
  an error — callers must treat "no rows" as "nothing to show", never
  as an error state. Deliberately exposes counts only, so the dot
  never needs row-level access to the moderation queue. Authenticated
  only (`anon` has no EXECUTE grant).
- `get_poems_page(p_sort, p_limit, p_offset, p_query, p_category_id, p_tag)` —
  public sorted, paginated poem listing with like counts and an exact total;
  disputed poems remain included.
- `list_poets(p_sort, p_query, p_limit, p_offset)` — public, paginated poet
  listing with inclusive poem and like counts. Sorts: poems, likes,
  `views_desc`. `avg_likes_per_poem` is still returned but no longer shown.
- `get_poet_highlights(p_poet_ids)` — public; for up to 100 poets, total reads
  (disputed poems included) and the title and likes of the most-liked poem, or
  the most-read one when none is liked (disputed poems never picked).
- `get_recommended_same_category(p_poem_id, p_limit)` — public random
  recommendations from the same category, excluding the current and disputed
  poems.
- `get_recommended_same_poet(p_poem_id, p_limit)` — public random
  recommendations from the same poet, excluding the current and disputed
  poems.
- `get_adjacent_poems(p_poem_id)` — public stable previous/next poem lookup
  ordered by `poem_number`, with wraparound and disputed poems included.
- `set_moderator(uuid, bool)`, `search_users_for_admin`,
  `recent_users_for_admin`, `list_moderators` — super admin only. These are the
  only functions that return emails; show them only on `/moderate/admins`.
- `record_poem_share(p_poem_id)` — public, capped per day in the database;
  called through `POST /api/poems/[id]/share` after a share or copy succeeds.
- `touch_user_activity()` — authenticated; at most one row per user per day.
- `stats_*` — super admin only (`stats_guard()` raises "not found" for others),
  aggregates only, at most 400 buckets. Listed in `docs/stats-dashboard.md`.
- `get_site_stats()` — public security-definer aggregate counts for published
  poems, real poets with published poems (excluding the seeded Folk poetry
  pseudo-poet), and favorites.

## Row-Level Security — key points (do not weaken any of these)

- `poets`: public read. Insert/update/delete restricted to
  moderator/admin via RLS policy for direct access. The only way a
  regular user affects `poets` is indirectly, through the security
  definer function `upsert_my_poet_profile()`, which only ever touches
  the calling user's own linked poet row.
- `poem_submissions`: users read/insert only their own rows, and can never set
  a status other than `pending` or any review field. Staff read
  and update all. Own-row `update` and `delete` are also allowed, but ONLY
  while the row is still `pending` — `poem_submissions_update_own` (using AND
  with check `auth.uid() = submitted_by and status = 'pending'`) and
  `poem_submissions_delete_own` (using the same predicate), applied live in
  migration `20260927000000_submission_edit_cancel_policies.sql` together
  with the `grant delete ... to authenticated` those policies need. Once a
  moderator approves or rejects a row those clauses stop matching, so the
  database itself refuses further user edits or deletes regardless of what a
  client sends; staff are unaffected and keep working through
  `poem_submissions_update_staff_all`.
- `poems`: public read — ALL rows, including disputed ones (see
  "Disputed poems" below). NO insert grant for `anon`/`authenticated`
  at all — only `approve_poem_submission()` and `restore_poem()` create rows here.
  Staff-only update policy. NO delete grant for anyone: use `remove_poem()`.
- `favorites`: standard own-row policies for insert/read/delete.
  Aggregate counts reach the public only through the
  `get_poem_favorite_counts` / featured RPCs above.
- `reports`: any authenticated user can insert one (always `open`, with no
  resolver and no former tag); read/update are
  staff-only (that's why `has_open_report()` exists for the UI).
  `reports_delete_own_open` lets a user delete their own report while it is
  still `open` (`auth.uid() = reported_by and status = 'open'`, plus the
  `grant delete` it needs) — the "Cancel report" action on `/poems/[id]`.
  Hard delete, no "cancelled" status; the moment a moderator resolves the
  report the clause stops matching and the reporter can no longer withdraw it.
- `profiles`: users read/update their own row but cannot change their
  own `role` or `poet_id` (only `upsert_my_poet_profile()` links a poet). No policy lets anyone update another profile. Staff can read all
  profiles.
- `categories`: public read; staff-only insert/delete (insert requires
  `created_by = auth.uid()`); no direct update for clients.

## Disputed poems (public flow — supersedes the old "hide" rule)

A disputed poem STAYS publicly readable everywhere; it is marked with a
red "disputed" tag (a UI concern) instead of disappearing from
browse/search. Moderators can close a false report without touching the poem ("Dismiss report"), or mark
the poem disputed and then:

- **Republish** — restore `attribution_status` from
  `reports.former_attribution_status` (verified or community).
- **Remove** — with a reason, through `remove_poem()`. It can be restored for 30 days at
  `/moderate/removed`. People who had liked it see a notice card on `/favorites` (title
  and poet, never the text) until they clear it; the submitter sees "Removed" and the
  reason on `/my-submissions`.

Moderators also have Edit and Remove on the poem page itself (`PoemStaffMenu`, added in the
browser because the page is stored for everyone), for example for a request by email.

A ban (`ban_member()`, "Ban submitter" on report and submission cards) stops submitting,
liking, and reporting. The member's poems stay unless the moderator chooses otherwise.

## Copyright / rights notes for the agent

- Do not build any feature that lets users bulk-import poem text from
  external sites via scraping — legal risk, not just technical.
- The `source` field on submissions and the `reports` mechanism exist
  specifically to give the project a defensible moderation and takedown
  trail. Don't remove or make them optional.

## Pages / routes (current)

- `/` — public informational landing page for Medbl, with bilingual product
  explanations, photography, moderation and attribution details, and links to
  `/signup` and `/home`. It contains no live app search, poem listings, or
  account tools. Its only live data are the totals from `getSiteTotals()` (poems, poets,
  reads, favorites; zeros hidden, never invented), in their own section, one
  centered card each, which count up with `CountUp`; its hero uses the crisp `public/images/hero-bg.jpg` as a
  standalone rounded image with white copy over the darker lower area, without
  a separate text card; it must remain readable without JavaScript, cookies, or
  login. Its motion is tied to the scroll position in CSS ("Landing motion" in
  `app/globals.css`): the page slides over the hero, and words, cards, and photos come
  into focus. Browsers without scroll timelines get `useRevealFallback()`. Nothing may
  be hidden without JavaScript or under reduced motion, and links must stay sharp while
  they can be used.
- `/search` — full search results (noindex): poems with the matching lines, then poets
  and categories. Every search box suggests while typing through
  `useSuggestions()` and `GET /api/suggest`; never add a second search path.
- `/categories/[slug]` — one category's poems. There is no page of all categories: they
  are a section of `/home`, and `/categories` redirects there (308, `next.config.ts`).
- `/browse` — index of poems and poets by first fidel (`/browse/poems/[letter]`,
  `/browse/poets/[letter]`), of lines by last letter (`/browse/endings/[letter]`, the
  exact syllable, noindex), plus `/browse/most-viewed` and `/browse/most-loved`.
- `/learn/[slug]` — articles from `lib/content/articles.ts`. Drafts are noindex and
  linked from nowhere (`docs/seo-content-todo.md`).
- `/home` — app home, in this order: search, recent poems, featured poems
  (`get_featured_poems`), "Discover by alphabet" (`AlphabetIndex`: poems and poets by
  first letter, lines by last letter), all categories (`#categories`), and featured poets
  (`get_featured_poets`).
- `/poems`, `/poems/[number]/[slug]` — poem browse and detail. The poem page hosts
  favorite toggle, report dialog, and the disputed tag when applicable. Old
  `/poems/<uuid>` and `/poems/<number>` addresses redirect (308).
- `/poets`, `/poets/[slug]` — poet directory and poet detail (their
  published poems). Old `/poets/<uuid>` addresses redirect (308).
- `/favorites` — the signed-in user's favorited poems (redirects to
  `/login` when signed out).
- `/submit` — poem submission entry point (see flow below).
- `/my-submissions` — the signed-in user's submissions with status
  badges (pending / approved / rejected + reason). Redirects to
  `/login` when signed out.
- `/profile` — poet details + account settings (see below).
- `/login`, `/signup` — minimal auth forms + Google OAuth button.
- `/auth/callback` — OAuth code-exchange route handler. `/auth/confirm` — opens the links in
  confirmation and reset emails.
- `/moderate` — dashboard overview: what waits, and for the super admin a short summary.
- `/moderate/categories` — add, rename, and delete categories (`CategoryManager`).
- `/moderate/submissions` — review queue; inline poem/proposed-poet
  editing, fuzzy poet matching, approve/reject.
- `/moderate/reports` — resolve reports; dispute / republish / remove
  poem actions.
- `/moderate/repeats` — published poems that look alike: compare, mark as copy, remove, or
  "Different poems". The queue shows repeats with `?show=repeats`.
- `/moderate/poets` — search poets, verify, edit, and join two records of the same poet.
- `/moderate/removed` — removed poems (restore, erase now) and banned members (lift ban).
  Members are named by poet name, never by email.
- `/moderate/admins` — super admin only: find users and add or remove
  moderators.
- `/moderate/stats` plus `/growth`, `/content`, `/engagement`, `/moderation`,
  `/health` — super admin only: d3 dashboard (`docs/stats-dashboard.md`).
- `/dev/charts` — chart gallery, in development and E2E builds only
  (`page.dev.tsx`).
- `app/moderate/` has two route groups: `(staff)` for the pages moderators see
  and `(owner)` for super-admin pages. Every owner layout, page, and action
  calls `requireSuperAdmin()`, which returns a 404. Moderators see no trace of
  the owner sections. `proxy.ts` is never the authorization check.
- `/terms`, `/privacy` — legal pages, linked from footer/signup/submit.
- `app/not-found.tsx` — themed 404 page (warm palette tokens + shadcn
  Card/Button, bilingual via the `NotFound` messages namespace, always
  rendered inside the normal header/footer chrome). Shown for
  unmatched routes and for `notFound()` calls (e.g. unknown
  `/poems/[id]` or `/poets/[id]`).
- `/saved` — poems saved on this device (installed mobile app only; elsewhere it
  explains that). An open poem is `/saved#<id>`.
- `/offline` — shown by the service worker when a page cannot be reached.
- `app/manifest.ts` — PWA web manifest (installable app;
  `install-app-prompt.tsx` shows the install banner).

Category administration lives on `/moderate/categories`.

## Search engines (follow for every public page)

- **Poem text is in the first HTML response**, complete, one `<p id="stanza-N">` per
  stanza with `<br>` between lines and no interface text inside. Never load it in the
  browser, shorten it, or show it only in an image.
- **Addresses:** `/poems/{number}/{slug}`, `/poets/{slug}`, `/categories/{slug}`.
  Build them only with `lib/seo/urls.ts`; never put a uuid in a public link. Slugs are
  written by database triggers and never change by themselves. When staff change one,
  the old one stays in `slug_redirects` and answers 308. Existence checks belong in a
  `layout.tsx` above `loading.tsx`: below it, the status is always 200.
- **Metadata** comes from `publicMetadata()` (`lib/seo/metadata.ts`) with the helpers
  in `lib/seo/text.ts`: Amharic, unique, title at most 60 characters ending in
  "| መድብል", description at most 160. Poem: `{title} — {poet} | መድብል`, described by its
  first lines. Canonicals, titles, and structured data stay Amharic when the interface
  is English. One `h1` per page. Untitled poems show their first line
  (`displayTitle`).
- **Never indexed:** moderation, account, sign-in, and submit pages (`PRIVATE_ROBOTS`);
  `/search`; `/browse/endings/…`; and lists with any parameter other than `page` (`noindex, follow`, with
  the clean list as canonical). robots.txt closes `/api/`, `/moderate`, `/auth`,
  `/profile`, `/my-submissions`, and `/submit`; those pages also send noindex. Do not
  close any other noindex page there, or crawlers cannot read the noindex.
- **Only published content** in sitemaps, the feed, share images, structured data, and
  IndexNow. A waiting or rejected poem answers 404 and never appears in metadata.
- **Structured data** only through `lib/seo/json-ld.ts`: Organization, WebSite,
  CreativeWork (never "Poem"), Person, CollectionPage with ItemList, BreadcrumbList,
  Article. Never ratings, reviews, FAQs, products, or view and like counts. Folk poetry
  has no author. `sameAs` only for real profiles.
- **Stored pages:** public pages read through `lib/public/` with a client without
  cookies, tagged `public-content`, and are renewed every 10 minutes or at once by
  `publicContentChanged()`. Call it, and `pingIndexNow()`, in every action that changes
  published content. Anything about the reader (header, hearts, own report) loads in
  the browser from `/api/me` and `/api/poems/[id]/me`, never in the stored page.
  Links to sign-in on stored pages need `prefetch={false}`.
- Bots are not counted as readers, and counting never delays a page.
- Before finishing a change to public pages run `npm run seo:audit -- <address>`; CI
  does too. `npm run seo:lighthouse` measures speed. Owner's guide:
  `docs/seo-playbook.md`.
- `CANONICAL_HOST_REDIRECT=1` only after `medbl.et` is the primary domain in Vercel
  (playbook, step 1), otherwise the redirects loop.

## Messages from actions (follow for every action)

- An action answers with a code such as `"poemGone"` or `"titleLong:200"`, never a sentence.
  Codes are typed (`ActionError` in `lib/action-errors.ts`); their texts are in the
  `ActionErrors` messages, in both languages (`tests/messages.test.mjs` checks). Schemas in
  `lib/validation.ts` use the same codes. Show them with `<ActionError>`.
- Text from the address is only shown through `<AddressNotice>`, which knows only codes.
- Forms use `useFormAction()`, not `useActionState()`: a lost connection then keeps the form
  and what was typed, instead of showing the error page. A long form that stays open after an
  answer also gets `ref={keepValues}`, or its selects jump back to their first value.
- A moderator's save carries what the card was opened with (`seen_title`, `seen_body`). If the
  submitter changed the poem meanwhile, it is refused with `submissionChanged`.
- `/reset-password` needs the short-lived `medbl-recovery` cookie that `/auth/confirm` (or `/auth/callback`) sets
  when a reset link was opened. Being signed in is not enough.

## Loading states (follow for every page and feature)

A skeleton shows exactly what is coming: the same components, as many of them, with
text as long. It is never a drawing of a page, and never a number of cards someone made up.

- **How:** the page's markup lives in `view.tsx`. `page.tsx` renders it with data,
  `loading.tsx` renders the same view inside `<LoadingView>`
  (`components/skeletonize.tsx`). `<Blank>` turns what is inside into grey shapes with
  CSS (`.skeletonize`), and `outlineOf()` / `cardOutline()` (`lib/outline.ts`) replace
  words with letters of the same width. Headings and toolbars that do not depend on
  data stay outside `<Blank>` or get the class `skeleton-keep`.
- **Public lists:** `loading.tsx` is an async component that makes the same stored
  `lib/public/` calls as the page's first view, so it costs nothing extra.
  `ListSkeleton` picks the number of cards from the total, `?page`, and `?category`.
- **Pages with params:** `loading.tsx` receives none, so the layout builds the skeleton
  and passes it down with `<SkeletonSlot>`; `loading.tsx` only exports `LayoutSkeleton`.
- **Personal and staff lists:** the count comes from the session (`countFavorites()`)
  or the staff layout (`useStaff()`), and the shapes from the last visit in this tab
  (`RememberShape` / `recallShape`: outlines only, in memory, dropped on sign-out).
- **Stored pages** (`force-static`) use `StoredPageLoading` / `StoredLayoutSkeleton`:
  their HTML arrives complete, and placeholder letters must never be in it.
- **A `loading.tsx` also covers every route below it.** Where a page has subpages, put it
  with its `loading.tsx` in an `(index)` group, or a poem would first look like the list.
- **When nobody can know what is coming** (search results, a tag, a first visit), show
  the known heading and `<LoadingBlock />`, the spinner. A list known to be empty shows
  its real empty state.
- **Actions:** a button or select disables itself and shows `<LoadingSpinner />`. A
  filter, order, or page change keeps the old list visible and spins in the control.
  Links to pages use `<LinkPending />`, which appears only when the answer is slow.
- In a loading state nothing may fetch, track, or load scripts (`useIsLoadingView()`),
  repeat structured data (`<NotWhileLoading>`), or add a second `h1` (`<PageTitle>`).
- `ChartFrame` draws its own ghost while loading, as high as the chart last was.

## Offline and saved poems

- Saving works ONLY in the app installed on a phone or tablet. Visibility is
  pure CSS: the `mobile-app:` Tailwind variant in `app/globals.css` (coarse
  pointer plus standalone display mode). Never gate it with JavaScript state.
- `SavePoemButton` (bookmark) sits beside copy and share in `PoemActions`.
  Copies live in localStorage through `lib/saved-poems.ts`: no account, no table,
  nothing sent to Medbl. The privacy policy describes this; change both together.
- Opening `/saved` online refreshes the copies and removes poems that are no
  longer published, so takedowns reach devices. Keep this. A failed request must
  never be read as "taken down".
- `public/sw.js` stores only `/offline`, `/saved`, and their assets, fetched
  WITHOUT cookies. Asset folders differ between Vercel and local builds, so after
  changing it also check offline reading on the live site. Never cache any other page or an API response. Both pages must
  hold nothing personal and work without the server; links on them that must work
  offline are plain `<a>` elements.
- The worker is registered as `/sw.js?v=<build>` (`NEXT_PUBLIC_APP_VERSION`), so
  each deployment renews the stored copy and deletes the old one.
- The installed app shows the compact footer everywhere except on the landing
  page `/`, which always shows the full footer.

## Profile page (`/profile`)

Requires auth (redirect to `/login` if not logged in). Two independent
sections:

**1. Poet details** — name_am (required to save), name_en, birth_year,
bio (all optional except name_am). Prefilled from the user's linked
`poets` row if `profiles.poet_id` is set, otherwise blank. Saving calls
`upsert_my_poet_profile(...)` (security definer function), which
creates the poet row and links it on first save, or updates the
existing linked poet row on subsequent saves.

## Security invariants & guidelines (added on `security-hardening`)

- **No service-role / secret key in the app:** Medbl uses ONLY `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` plus the caller's session JWT. Never add `SUPABASE_SERVICE_ROLE_KEY` or `sb_secret_*` to app code or client env.
- **Database is the primary security boundary:** RLS is enabled on every `public` table. `TRUNCATE`, `REFERENCES`, and `TRIGGER` are revoked from `public`, `anon`, and `authenticated` (with matching `ALTER DEFAULT PRIVILEGES`). `poems` has no `INSERT` grant. Trigger/internal functions (`handle_new_user`, `rls_auto_enable`, `log_audit_event`, `enforce_*_caps`) have no client `EXECUTE` grant.
- **`SECURITY DEFINER` rules:** Always pin `search_path = public, pg_temp` (or `''` with schema-qualified names), check `is_staff()` / `is_admin()` / `auth.uid()` inside the body, clamp `p_limit` / `p_offset`, and escape `%`, `_`, `\` in `ILIKE`.
- **Input limits & validation:** Single source of truth in `lib/limits.ts` + `lib/validation.ts` (Zod, Unicode NFC normalization, control/zero-width stripping), mirrored by DB `CHECK` constraints and `BEFORE INSERT` per-user cap triggers (max 10 pending submissions, 20 submissions/24h, 10 reports/24h).
- **Rate limiting:** `lib/rate-limit.ts` backed by atomic Postgres `public.check_rate_limit` RPC (`20261221000000_rate_limits.sql`) with SHA-256 hashed keys and bounded in-memory fallback. Limits per IP address stay wide, because mobile networks put many people behind one; the database accepts at most 1,000 per window.
- **Redirects & errors:** Always validate internal redirects through `lib/safe-redirect.ts`. Map errors via `lib/errors.ts` and log structured non-PII events via `lib/logger.ts`.
- **Headers & CSP:** `next.config.ts` sets HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`, `poweredByHeader: false`, `X-Robots-Tag: noindex` on private routes, and `Content-Security-Policy-Report-Only` (see `docs/security/csp.md`).
- **Accountability & privacy:** Trigger-based `public.audit_log` (staff `SELECT` only, skips `view_count`-only updates), `profiles.banned_at`/`banned_reason` (`ban_user`, `unban_user`, enforced in write policies), `set_moderator` (super-admin-only; `set_user_role` is retired), `export_my_data()`, and `delete_my_account()` (refuses staff).
- **Env validation & boundaries:** `lib/env.ts` (`import "server-only"`) and `lib/env.client.ts` validate env vars via Zod. Add `import "server-only"` to new server-only modules.
- **View counts:** Tracked post-mount via `POST /api/poems/[id]/view` (`isbot` check, 6h `HttpOnly` cookie dedupe, Origin/`Sec-Fetch-Site` check, rate limit).
- **Guidelines for future changes:** Every new RLS policy or RPC should ship with a pgTAP assertion in `supabase/tests/`. Every new server action must authenticate, authorize against DB/RLS, validate input with Zod, whitelist fields, rate-limit, and avoid returning raw errors. Every new third-party script/origin requires a CSP review in `next.config.ts` and `docs/security/csp.md`.
- **Contact:** `contact@medbl.et` · Canonical site: `https://medbl.et` (`NEXT_PUBLIC_SITE_URL`).
- **Security docs:** `docs/security/` (`threat-model.md`, `findings.md`, `db-audit.md`, `csp.md`, `server-actions.md`, `environments.md`, `dependencies.md`, `manual-checklist.md`, `SECURITY-REPORT.md`), `docs/RUNBOOK.md`, `docs/INCIDENT-RESPONSE.md`.

**2. Account settings** — change email, change password.

- Email change: `supabase.auth.updateUser({ email })`. Supabase's
  default behavior sends a confirmation link to both current and new
  email — rely on this, don't build a custom flow.
- Password change: uses the **current-password confirmation** method
  (not the reauthentication/nonce method):
  ```
  supabase.auth.updateUser({
    password: newPassword,
    current_password: currentPassword
  })
  ```
  This requires "Require current password when changing password" to
  be enabled in Supabase Auth settings (Authentication → Sign In /
  Providers → Email) — already enabled in this project.

**Redirect-after-save behavior:** every link/button that sends a user
to `/profile` must append a `redirect` query param set to where they
should return to after saving. The only case where `redirect` points
at the "submit my own poem" flow is when the user was sent to `/profile`
specifically because they tried to submit their own poem without a
poet profile set up yet. Saving account settings does not trigger this
redirect — the user stays on `/profile`.

## Poem submission flow (current)

`/submit` is the ONLY entry point for adding a poem. On entry, the
user chooses one of two paths:

**1. "This is my own poem"**

- If `profiles.poet_id` is set: no poet fields shown — proceed straight
  to poem fields (title, body, category/tags, source), using that
  `poet_id`.
- If null: redirect to `/profile?redirect=...` with a message
  explaining they need to set up their poet profile first. Once saved,
  they're sent back to finish the submission.
- `source` is NOT free text on this path. It is auto-filled with a fixed
  bilingual constant and the input is `disabled` — "Personal knowledge" /
  "የግል እውቀት" (`Submit.ownSourceValue`). This is a real value that is
  actually stored in `poem_submissions.source`; the user simply cannot
  edit it, because there is no external provenance for their own poem.
  Because a disabled input is never submitted by the browser, the form
  pairs the disabled display input with a hidden input carrying the same
  `name="source"` value. **Any future edit flow for pending submissions
  MUST apply this identical rule when editing a self-submitted poem.**

**2. "This is another poet's poem"**

- Search-and-select an existing poet by name, or expand the inline
  "didn't find the poet? add details" form to propose a new one
  (populates `proposed_poet_name_am`/`name_en`/`bio` instead of
  `poet_id`). Never touches the user's own profile.
- The poet field is **pre-selected with the seeded "Folk poetry" poet**
  (`የህዝብ ግጥም`), the default attribution for poems whose author isn't
  known — so the user does not have to search for it. The page looks
  this poet up by `name_en = 'Folk poetry'` (never by a hardcoded id,
  since ids differ between environments) and passes it to
  `SubmitPoemForm` as `defaultPoet`. Searching for and selecting a real
  poet replaces it, and expanding the inline proposal form clears it
  exactly as it would for any other selection. `source` on this path
  remains a normal required free-text input.

Either path inserts one row into `poem_submissions` with `status =
'pending'`. Self-submitted poems are NOT auto-approved.

If the text looks like a published poem, nothing is sent at first: the form shows
`RepeatNotice` with links, "Go back", and "Send anyway" (`send_anyway=1`).

After a successful submission, the confirmation keeps the "pending
moderator review" explanation and links to `/my-submissions`
(`Submit.viewMySubmission`) — it does NOT offer to switch to the
"another poet's poem" path any more. The inter-path "this is actually
the other path" link lives inside each form's body, so it disappears
along with the form once submission succeeds.

## Moderation workflow (current)

1. Submission appears in `/moderate/submissions` with status `pending`.
2. If `poet_id` is already set: moderator reviews poem content/source
   and approves or rejects. No poet resolution needed.
3. If `proposed_poet_name_am` is set: moderator sees it labeled "New
   poet proposed", plus the top 3 existing poets most similar by
   `pg_trgm` similarity (`match_poets()`). Moderator can pick a match
   or proceed with creating the new poet as proposed.
4. Moderator can edit poem fields and proposed-poet fields inline
   before approving.
5. Approval calls `approve_poem_submission(p_submission_id,
p_attribution_status, p_poet_id)` — resolves poet_id (provided,
   newly created from proposed fields, or the submission's own),
   inserts into `poems` (copying `category_id`), marks the submission
   `approved`.
   If the text looks like a published, waiting, rejected, or removed one, the card shows
   `RepeatMatches`: compare, reject as a repeat (reason `repeat`, translated, with a link for
   the submitter), use a longer text to complete the published poem, or approve as a new
   poem or as a copy.
6. Rejection: `status = 'rejected'` with a required `rejection_reason`.
7. `poet_requests` and `/poets/request` do not exist.
8. Reports: any authenticated user can file one from a poem's page
   (duplicate open reports by the same user on the same poem are
   blocked at the DB level). Moderators resolve them from
   `/moderate/reports` and can dispute → republish or remove the poem
   (see "Disputed poems").
9. Categories: staff manage the bilingual category registry from
   `/moderate/categories` (`CategoryManager` component); deletion goes through
   `delete_category()` and is blocked while still referenced.

## Auth session middleware

`proxy.ts` first redirects to the one address of a page, answers the IndexNow key
file, and picks the language variant. Then it calls `updateSession()` from
`lib/supabase/middleware.ts`, which skips guests without a session cookie, verifies the session with `getClaims()`, refreshes Supabase auth
cookies, and forwards session cache-control headers on matched requests.
It does not delete cookies on a failed or missing-session check. The OAuth
callback exchanges the PKCE code using the shared server client, whose
cookie adapter writes the session through Next.js's Route Handler cookie
API. If Supabase returns an OAuth code to `/` instead of the callback path,
`proxy.ts` forwards it to `/auth/callback`.

## TypeScript / project config notes

- Path alias `@/*` maps to the repo root.
- `tsconfig.json`'s `exclude` array contains ONLY `node_modules` —
  there is no explicit exclusion for `supabase/`. The Deno edge-function
  scaffold under `supabase/functions/` (a single `test` function
  registered in `supabase/config.toml`) is Deno code outside the
  Next.js build pipeline, so it simply never enters the app's TS
  compilation unit.
- `app/actions.ts` holds the server actions used by the client forms
  (submission, profile, moderation actions, report resolution).
- `lib/` helpers: `lib/supabase/` (browser/server clients + middleware
  session refresh), `lib/favorites.ts`, `lib/moderation.ts`,
  `lib/relations.ts`.

## Build order — completed so far

1. Next.js + Tailwind scaffold, layout, fonts — done
2. Supabase schema + RLS (profiles, poets, poem_submissions, poems,
   favorites, reports; auth trigger; role helpers) — done
3. Supabase Auth (email/password + Google OAuth) + session-refresh
   middleware — done
4. Public browse pages (poets, poems) + poem detail — done
5. Favorites (own-row RLS, favorite toggle UI, `/favorites` page) —
   done
6. Report/flagging UI + cross-session dedup (partial unique index,
   `has_open_report()` RPC) — done
7. Moderator dashboard (submissions queue, reports) — done
8. Disputed-poem public flow (stays visible with red tag; republish
   via `former_attribution_status`; staff poem delete) — done
9. Poet proposal merged inline into submissions (`poet_requests`
   dropped; `match_poets()` fuzzy matching) — done
10. `/profile` page (poet details + account settings) + the "my own
    poem" redirect-to-complete-profile flow (`upsert_my_poet_profile()`
    incl. self-healing profile link) — done
11. Universal poem search (`search_poems()` + header search component)
    — done
12. Featured poets/poems RPCs + favorite counts — done (iterated:
    log-scale scoring, `liked_poem_count`, dedup + numeric-cast fixes)
13. Bilingual categories registry (`categories` table, FK-based
    `category_id` on poems/submissions, category manager, staff delete
    guard) — done
14. Full UI rebuild with shadcn/ui, mobile-first, hamburger nav, theme
    toggle — done
15. Terms of Service and Privacy Policy pages, linked from
    footer/signup/submit — done
16. Amharic/English UI translation (next-intl, cookie-based,
    `Africa/Addis_Ababa` formatting zone) — done
17. PWA manifest + install prompt — done
18. Deployed to Vercel + Supabase, live — done
19. Sequential human-facing poem numbers (`poems.poem_number` with dedicated
    sequence, publish-order backfill, "#N" on poem cards + poem page;
    `get_featured_poems` returns the number) — done
20. Per-poem view counts (`poems.view_count` + public security-definer
    `increment_poem_view()` RPC; incremented server-side exactly once per
    `/poems/[id]` request, eye icon + count displayed to the left of the
    favorite count on poem cards and the poem detail page;
    `get_featured_poems` returns the count) — done
21. Display/layout fixes: poet detail page's poem list is now the same
    three-column grid as home/`/poems`; the poem number on `/poems/[id]`
    is a large Lora focal element above the title (cards keep their
    small "#N" badge); the verified/community/disputed attribution
    badges (poem cards + poem detail) carry a muted lucide `Info` icon
    with a shadcn `Tooltip` explaining the tag
    (`verifiedTooltip`/`communityTooltip`/`disputedTooltip` in both
    message files — the Amharic drafts are flagged for review in
    `messages/am.json`); `/poems` now lists ALL published poems
    (disputed included, per the "Disputed poems" flow) at 12 per page
    with the shadcn `Pagination` component, `?page=` URL state that
    preserves `q`/`category`/`tag`, an exact total count, and a
    `app/poems/loading.tsx` shadcn `Skeleton` placeholder; home
    "Featured poems" requests the top 5 via
    `FEATURED_POEMS_LIMIT` — done
22. Mandatory submission category + per-list filters: `poem_submissions.category_id`
    is now NOT NULL (new `Uncategorized`/`ያልተመደበ` fallback category,
    backfill of legacy nulls, then the constraint — applied live via
    `supabase db push`; `poems.category_id` stays nullable); the category
    select is required on both `/submit` paths with an inline error and is
    re-validated in `submitPoem()`; `/my-submissions` and `/favorites`
    gained combinable category + poet filters
    (`components/list-filters.tsx`, shadcn `Select`, options built only from
    the signed-in user's own rows via `lib/filter-options.ts`,
    `?category=`/`?poet=` URL state that preserves existing params, and a
    "Clear filters" control) — done
23. Ethiopian calendar birth year input and dual-year Gregorian display:
    `poets.birth_year` remains a Gregorian integer column in the database;
    `lib/calendar.ts` encapsulates day-level approximation conversions
    (`ecToGc`, `gcToEc`, `formatEcAsGcRange`, `formatStoredGcYearDisplay`);
    the profile form accepts Ethiopian Calendar input labeled "Birth year (E.C)" /
    "የትውልድ ዓመት (ኢ.አ)" with a live dual-year Gregorian preview
    (e.g. `2018` shows `2025/26 gc`), converts to Gregorian integer on save, and
    converts back to Ethiopian year on load; read-only display on `/poets/[id]`
    shows the derived Ethiopian year with the dual-year Gregorian range — done
24. Seeded "Folk poetry" poet + submission-flow defaults: new migration
    `20260926010000_seed_folk_poetry.sql` seeds the system poet
    `የህዝብ ግጥም` / `Folk poetry` (`verified = true`, `created_by = null`)
    as the default attribution for poems of unknown authorship, guarded by
    a `where not exists` clause so re-running is a no-op — done. The
    post-submit confirmation now links to `/my-submissions`
    (`Submit.viewMySubmission`) instead of prompting "is this another
    poet's poem?" (the inter-path switch link moved inside each form so it
    vanishes on success); the "my own poem" path auto-fills `source` with
    the fixed bilingual `Submit.ownSourceValue` ("Personal knowledge" /
    "የግል እውቀት") and disables the input, pairing it with a hidden
    `name="source"` input so the real value is still submitted (this rule
    must be replicated in any future pending-submission edit flow); and
    the "another poet's poem" path pre-selects the Folk poetry poet via a
    `name_en = 'Folk poetry'` lookup passed to `SubmitPoemForm` as
    `defaultPoet`, with `PoetSelect` keeping its search box live while a
    poet is selected so the default can be swapped at any time — done
25. Edit + cancel for pending submissions: the two `/submit` form components
    were collapsed into one shared `components/poem-submission-form.tsx`
    (`PoemSubmissionForm`, props `path: "own" | "other"`, `editMode`,
    `initialValues`, `lockedPoetId`/`lockedPoet`); `submit-poem-form.tsx` and
    `own-poem-form.tsx` are now thin wrappers over it, so creating and editing
    share one copy of the field set, the mandatory category rule and the
    poet/proposed-poet XOR. `updateMySubmission()` and `cancelMySubmission()`
    in `app/actions.ts` back the flows (the pre-existing moderator
    `updateSubmission()` is untouched). `/my-submissions` gives every `pending`
    card two icon-only buttons — `Pencil` and `Trash2`, styled exactly like the
    like/copy/share buttons in `components/poem-actions.tsx` — hosted by
    `components/submission-actions.tsx`: edit opens a shadcn `Sheet` holding
    the shared form pre-filled from the row, cancel asks for confirmation in a
    shadcn `AlertDialog` and then hard-deletes the row (toast + row disappears
    via `revalidatePath`). "Own poem" rows keep their attribution locked and
    their `source` on the fixed disabled bilingual constant; "another poet's
    poem" rows get the full poet search/select-or-propose UI, defaulting to the
    row's CURRENT poet rather than the Folk poetry default. Edits update the row
    in place and leave `status = 'pending'`. Approved/rejected rows render no
    actions at all. Backed by the new own-row RLS policies
    (`poem_submissions_update_own` / `poem_submissions_delete_own`, both scoped
    to `submitted_by = auth.uid() and status = 'pending'`, plus the
    `grant delete` they require) in migration
    `20260927000000_submission_edit_cancel_policies.sql`, applied live via
    `supabase db push` and verified against the live database — done
26. Cancel your own open report: the "already reported" note on `/poems/[id]`
    (driven by `has_open_report()`) now carries an icon-only `X` cancel button —
    exact variant/size/className of the like/copy/share icon buttons in
    `components/poem-actions.tsx`, no new style — that confirms through a
    shadcn `AlertDialog` and calls `cancelMyReport()` in `app/actions.ts`
    (hard delete, filtered on `poem_id` + `reported_by = auth.uid()` +
    `status = 'open'`). On success the client drops the "already reported"
    state locally so the normal "Report poem" link reappears without a reload
    (the `state.success` flag is preserved, so a report filed earlier in the
    same visit can also be withdrawn). Backed by the new `reports_delete_own_open`
    policy in migration
    `20260927010000_report_cancel_policy.sql`, applied live via
    `supabase db push` and verified against the live database — done
27. Pending-moderation notification dot: the staff-only security-definer
    RPC `get_moderation_pending_counts()` (migration
    `20260927020000_moderation_pending_counts.sql`) returns one row of two
    `bigint` totals — `pending_submissions` and `open_reports` — so the
    header can show a dot without exposing the moderation queue itself.
    Its body is gated on `where public.is_staff()`, so a non-staff caller
    gets ZERO ROWS rather than an error; `anon` has no EXECUTE grant at
    all. `getModerationPendingCounts()` / `hasPendingModeration()` in
    `lib/moderation.ts` wrap the call, and the site header fetches it
    server-side right after the role check that decides whether the
    Moderation link renders at all — so signed-out visitors and members
    cost zero extra queries. The dot itself is the new
    `components/moderation-dot.tsx` (a `destructive`-token filled circle
    plus `sr-only` text, `Nav.moderationPending` in both message files),
    rendered by both `desktop-nav.tsx` and `mobile-nav.tsx` from a `dot`
    flag on the nav link. Presence only, no count, and deliberately no
    seen/unseen tracking — it mirrors current totals, so it stays visible
    while work remains even after the moderator opens `/moderate`. No
    polling: it reflects the totals as of the current render, and every
    action that moves those totals (`approveSubmission`,
    `rejectSubmission`, `markReportDisputed`, `republishDisputedPoem`,
    `removeReportedPoem`, `submitPoem`, `cancelMySubmission`,
    `reportPoem`, `cancelMyReport`) additionally calls
    `revalidatePath("/", "layout")` so the header refreshes immediately
    — the dot lives in the root layout, which the path-scoped
    `revalidatePath` calls alone would not touch. Migration applied
    live via `supabase db push` and verified against the live database
    (anon denied, member returns zero rows, moderator returns the real
    totals) — done
28. `/moderate/submissions` restyle onto the current design system — pure
    appearance/structure pass, no logic, query or database changes.
    `components/submission-review.tsx` was the last page holding pre-rebuild
    markup: a hand-rolled `inputClass` string (7 fields), a hand-rolled
    `<li className="rounded-xl border…">` card, a raw `<select>` for
    attribution, raw `<input type="radio">` for the fuzzy poet matches, and
    a hardcoded `border-t pt-4` divider. It is now built from shadcn
    `Card`/`CardHeader`/`CardTitle`/`CardContent`, `Badge`, `Label`,
    `Input`, `Textarea`, `Select`, `RadioGroup`/`RadioGroupItem` and
    `Separator`, matching `/moderate/reports` and the poem detail page.
    Two leftover non-token colors are gone: `text-amber-700` on the
    "new poet proposed" legend and `focus:ring-zinc-400` on the
    attribution select + rejection-reason input (AGENTS.md "Design
    system" forbids raw palette values; everything is now `primary` /
    `secondary` / `accent` / `muted` / `destructive` tokens). The card
    header leads with the poem's own title in Lora (plus a date `Badge`
    and, when the poet is already resolved, a `secondary` poet `Badge`)
    instead of a generic "Review submission" label, the success state
    and every inline `Alert` gained a muted lucide icon, and the
    linked-poet field now uses the correct `Common.poet` label (it
    previously read "Poem"). Genuinely mobile-first: card padding is
    `px-4 py-5` up to `sm:px-6 sm:py-6` (was a fixed `p-6`), the save
    button is `w-full sm:w-auto` with its hint stacked above/below
    instead of `ml-3` inline, and approve/reject are full-width
    `size="lg"` at narrow widths before going two-column at `sm:`.
    Both two-column rows in the form are declared as
    `grid-cols-[minmax(0,1fr)] sm:grid-cols-2` with a `min-w-0` chain
    down to the controls: a bare `sm:grid-cols-2` leaves the implicit
    mobile column track as `auto`, which is floored by the
    `whitespace-nowrap` `SelectTrigger` min-content and would push
    BOTH halves of the row (attribution + reject, category + tags)
    past the card edge on a phone.
    Added `components/ui/radio-group.tsx` (the one shadcn primitive the
    app was missing) and `components/moderate-nav.tsx`, which replaces
    the layout's hand-rolled `<nav>` of hardcoded English links — the
    `/moderate` sub-nav now uses `Button` pills with a real active
    state and translated labels, and wraps instead of squashing. The
    submissions page heading now uses the existing
    `Moderate.pendingSubmissions` key with the live pending count. The
    submitted payload is unchanged and deliberately so: `submission_id`,
    `poet_id`, `title`, `body`, `category_id` (still `CategorySelect`'s
    default name), `tags`, `source`, `proposed_poet_*`, `match_choice`,
    `attribution_status` and `rejection_reason` are all still sent, and
    because Radix RadioGroup treats `""` as "nothing selected" the
    "create the poet as proposed" option is sent through a
    `create-new` sentinel that maps back to the original empty
    `matchChoice`, leaving `poet_id` derived exactly as before — so
    approve / reject / fuzzy-match selection / inline editing all
    behave identically. Verified with `tsc --noEmit`, `eslint` and a
    full `next build` (all clean) — done
29. App-wide loading states for network-triggering actions: every button or
    control that starts a request (a database write, an RPC, an auth action, or
    a navigation whose data comes from the server) now disables itself and shows
    an inline `Loader2` spinner for the whole duration, so a slow connection
    reads as "working" instead of "frozen". Two shared primitives make it one
    consistent pattern: `components/loading-spinner.tsx` (the single spinner;
    it deliberately carries no size class so the shadcn `Button`'s existing
    `[&_svg:not([class*='size-'])]:size-*` rules size it correctly in every
    variant) and `components/submit-button.tsx` (`useFormStatus`-driven submit
    button for a plain `<form action={serverAction}>` that has no pending state
    of its own). Components that already track their own request
    (`useActionState` / `useTransition`) render `<LoadingSpinner />` next to
    their existing `pending` flag instead. `components/language-toggle.tsx` is
    the reference implementation: `LocaleProvider` now wraps `router.refresh()`
    in a `useTransition` and exposes `isSwitching`, so the toggle disables and
    swaps its `አማ | EN` state for the spinner until the new RSC payload lands.
    Covered: login + signup submit (the only two forms that previously had *no*
    pending state at all), Google OAuth (whose label was a literal no-op —
    `{pending ? tAuth("googleAuth") : tAuth("googleAuth")}`), favorite heart
    (already had the pattern, untouched), poem submit + pending-edit save,
    submission-cancel and report-cancel AlertDialog confirm buttons, profile
    poet-details save + email change + password change, report submission,
    moderator approve / reject / save-edits, resolve / dispute / republish /
    remove poem, category add / save / delete (delete had no pending state and
    got its own `components/delete-category-button.tsx` purely to call
    `useFormStatus` inside its form), and `/poems` pagination — which was a raw
    `<a>` causing a full page load and now renders `next/link` with a
    `useLinkStatus`-driven spinner on the clicked control itself, alongside the
    existing `loading.tsx` skeleton for the content area. Two cases found by
    auditing beyond the original list: **sign out** in both `user-menu.tsx` and
    `mobile-nav.tsx` (an auth request with zero feedback) and the two debounced
    live-search fields (`universal-search.tsx`, `poet-select.tsx`), which now
    swap their magnifier for the spinner while the search RPC runs. Deliberately
    NOT given loading states, because they never touch the network: the copy and
    share buttons (clipboard / native OS share sheet, already have toast
    feedback), the theme toggle, and every pure client-side interaction
    (opening a menu, dialog, disclosure, or `list-filters`' `router.push`).
    Verified with `tsc --noEmit`, `eslint` and a full `next build` — done
30. Corrected `get_featured_poets` stats + avg-likes-per-poem: the
    aggregate no longer filters disputed poems out of the join, so
    `poem_count`, `favorite_count` and `liked_poem_count` — and
    therefore both inputs of the unchanged 40/60 log-scaled
    `featured_score` — now include poems currently marked `disputed`,
    consistent with "Disputed poems" above, where such poems stay
    publicly visible (one exclusion in the JOIN had been dropping a
    poem, its favourites and its weight all at once).
    `favorites_per_poem` and `favorites_per_poem_percent` are gone,
    replaced by `avg_likes_per_poem`: a raw `favorite_count /
    poem_count` average (1 dp, e.g. 3.2) that is NULL below
    `v_avg_likes_min_poems` (2 — a deliberately adjustable constant
    inside the function, mirrored by `MIN_POEMS_FOR_AVG_LIKES` in
    `app/page.tsx`); the threshold gates only that stat, never the
    ranking or list membership, so a one-poem poet still ranks and
    appears normally. On the home featured poet cards
    `Poets.likeRate` ("{rate}% liked") became `Poets.avgLikesPerPoem`
    ("Avg. {value} likes/poem" / "በአንድ ግጥም በአማካይ {value}
    ተወዶለታል", the Amharic draft flagged for review via
    `_avgLikesPerPoemNote` in `messages/am.json`), and the badge is
    omitted entirely rather than showing a "—" placeholder when the
    average is null. The no-RPC fallback in `app/page.tsx` also
    stopped excluding disputed poems, so its `poem_count` matches the
    RPC. Migration `20260927030000_featured_poets_inclusive_stats.sql`
    applied live via `supabase db push` and verified against the live
    database (anon RPC + real data) — done
  31. Added shape-matched page and section skeleton loading states across
    data-fetching routes and client search results, following the existing
    `/poems` loading pattern — done
  32. Added published submission-to-poem links, sorted paginated poem and poet
    listings, submission status pills, submission sorting, and links from
    approved submission cards to their published poems — done
  33. Added randomized recommended reads by category/poet and wraparound
    Previous/Next navigation by `poem_number` on poem detail pages — done
   34. Added shared dynamic back navigation that returns to same-origin in-app
     history when available and falls back to each page's sensible route — done
  35. Updated loading skeletons across current page layouts, including
    controls, responsive grids, moderation forms, adjacent navigation, and
    recommended reads — done
  36. Added 12-per-page pagination to `/poets`, including paginated `list_poets()`
    results, sort-preserving page links, total counts, and matching loading
    controls/skeletons — done
   37. Made the public landing and legal pages bilingual, server-rendered, and
     readable without cookies, JavaScript, or login, with explicit Medbl
     branding and Google user-data disclosure — done
   38. Moved the app home to `/home` with bilingual server-rendered app content
     and public collection statistics — done
  39. Integrated the Medbl brand kit assets, manifest icons, social images,
      favicons, and shared current-color logo component across the site — done
  40. Restored a separate informational landing page at `/`; the app home is
     available at `/home`, with the landing CTAs linking to `/signup` and
     `/home` — done
  41. Updated all brand assets (`app/` favicons and social images,
     `public/icons/` PWA icons, and `public/brand/` in-site logos) to
     `medbl-brand-kit-v3` — done
  42. Inverted PWA icons (`public/icons/icon-192.png`, `icon-512.png`,
     `icon-maskable-192.png`, `icon-maskable-512.png`) and
     `app/apple-icon.png` to `#2E2018` background with `#FBF3E6` mark;
     `icon-monochrome-512.png` and `app/manifest.ts` kept unchanged — done

  43. Super admin role, moderator management, usage counters, review
     timestamps, and the stats dashboard. Migrations `20261225000000` to
     `20261225050000` applied live. Amharic drafts in the `Stats` namespace and
     from `Moderate.adminsTab` on, plus the usage-counts bullet in the privacy
     policy, need review by a native speaker — done
  44. Offline support and saved poems for the installed app, the full footer on
     the app's landing page, and `PoetCard` (most loved or most read poem, likes,
     reads; zero figures hidden) in place of the average-likes badge described
     in item 30 — done
  45. App-wide logic audit. Migration
     `20261226000000_integrity_and_poet_highlights.sql` fixes the poet-profile
     overwrite, review fields writable by members, and double approval. In the
     app: reviewed submissions cannot be rejected or edited, sign-in keeps its
     `next` path, `/favorites` search filters the shelf (`ListSearch`),
     PostgREST `or` filters are built only by `containsFilter()`, submissions are
     validated against `lib/limits.ts` with a clear reason, the category manager
     refreshes and explains a refused delete, birth years are limited by the
     Ethiopian year, and lost connections no longer freeze the heart button or
     searches. Amharic drafts in `Saved`, `Offline`, `Poets`, and the privacy
     policy need review by a native speaker — done

  46. Search engines and verse search: readable addresses with redirects, Amharic
     metadata, structured data, share images, sitemaps, feed, IndexNow, category,
     index, and article pages, `/search` with spelling-tolerant line search, stored
     public pages, duplicate check for moderators, and the audit commands. Migrations
     `20261227000000` to `20261227030000`. The five articles are drafts, and the
     Amharic texts listed in `docs/seo-content-todo.md` need review by a native
     speaker — done

  47. Faster and more forgiving search: one search path for every box, near matches for
     titles, lines, and poets, stable result pages, and indexes that stay fast after edits.
     Migration `20261228000000_faster_search.sql`. `SearchPage.manyResults` is an
     Amharic draft that needs review by a native speaker — done

  48. "Discover by alphabet" on `/home`, with lines by their last letter. Migration
     `20261229000000_line_endings.sql`; until it is applied the last-letter tab is
     hidden. New Amharic texts in `Home` and `Hubs` need review by a native speaker — done

  49. Loading states that are the pages themselves ("Loading states"), spinners in every
     filter, order, and card link, one row for search, category, and order on `/poems` and
     `/poets` (`components/list-toolbar.tsx`; the submit button sits beside the heading),
     and categories only as a section of `/home` — done

  50. Poem removal with 30 days to restore, favorites notices, and bans in the app.
     Migration `20261230000000_poem_removal.sql`. Amharic drafts in `Removal`,
     `Favorites.removed*`, `MySubmissions.removed`, the privacy policy, and the terms need
     review by a native speaker — done

  51. Edge cases found as reader, member, and moderator: translated error codes, dismissing
     reports, editing published poems, the poets page, resending rejected poems, a readable
     audit log, and queues of 20 per page. Migration `20261231000000_moderation_tools.sql`.
     Amharic drafts in `ActionErrors`, `StaffPoets`, `Audit`, and the notes in `Moderate`,
     `MySubmissions`, and `Profile` need review by a native speaker — done

  52. Repeated poems: found by shared words in both directions, a notice for submitters,
     decisions on the review card, and `/moderate/repeats`. Migration
     `20270101000000_repeated_poems.sql`. Amharic drafts in `Repeats` and the privacy policy
     need review by a native speaker — done

  53. New dashboard with its own menu, and one frame for all public pages ("Page frame",
     "Dashboard frame"), with cards as tall as their text. No database change. Amharic drafts
     in `Moderate` (`_dashboardNote`) and `Removal.pageIntro` need review by a native
     speaker — done

  54. Ready for launch: wider limits per address, fewer account emails, and the launch bar.
     No database change. Amharic drafts in `LaunchBar` and the email paragraph of the privacy
     policy need review by a native speaker — done

## Stats dashboard rules

- d3 computes, React renders. Install single d3 modules only (`d3-scale`,
  `d3-shape`), never the full bundle, and never let d3 touch the DOM.
- Chart colors come only from the `--chart-1` to `--chart-5` tokens, in fixed
  order, with a dash pattern or label as a second cue. Never two y-axes.
- Wrap every chart in `ChartFrame`: it provides the table view, CSV export,
  empty state, and lazy drawing. Charts need `role="img"` with a summary,
  arrow-key reading, and no animation under reduced motion.
- CSV goes through `toCsv`, which blocks spreadsheet formulas.
- Stats are never put in a shared cache, never fetched from the browser, never
  logged, and never contain an email or user id.
- Buckets use Addis Ababa days and Gregorian dates, with weeks from Monday.
- Pure code in `lib/stats/` must stay importable by `node --test` (no `@/`
  value imports).

## Guidelines for future changes

- Add new migrations as new files under `supabase/migrations/` — never
  edit a migration that's already been applied to the live database.
- Any new privileged database operation should be a `security definer`
  Postgres function with an explicit authorization check inside it,
  following the pattern of `approve_poem_submission()` and
  `upsert_my_poet_profile()`.
- Prefer withholding a GRANT entirely over relying only on an RLS
  policy when a table should never be writable by regular users at all.
- Keep signup/login minimal. Any future "collect more info about the
  user" idea belongs on `/profile`, opt-in, not on the signup form.
- Any new UI must follow the "Design system" section above — warm
  palette tokens, Lora/Inter/Noto Sans Ethiopic, mobile-first, shadcn
  components — not ad hoc styling.
- Any new button that triggers a network request must include a loading
  state: disable the control and render `<LoadingSpinner />` (from
  `components/loading-spinner.tsx`) for the whole duration of the request, so
  a slow connection never looks frozen. Render it in place of the button's
  icon/label or alongside it, whichever suits the button's size. Use
  `<SubmitButton />` (from `components/submit-button.tsx`) for a plain
  `<form action={serverAction}>` that has no pending state of its own, or
  render the spinner next to an existing `pending` flag from
  `useActionState` / `useTransition`. `components/language-toggle.tsx` is
  the reference implementation. Do NOT add this to purely client-side,
  instantaneous interactions that never touch the network (opening a menu
  or dialog, toggling a disclosure, local form validation).
- **Every feature that loads or waits ships its loading state in the same change**: a
  skeleton for content that is on its way, a spinner for an action that is running.
  Follow "Loading states" below. A feature without them is not finished.
- Any new back button must use the shared dynamic back-navigation component
  rather than a hardcoded route.
- Never draw a skeleton by hand. It is the page's own view, so a changed layout
  changes its skeleton by itself; check that it still does.
- Keep this file in sync with reality at the end of every feature step
  — update the relevant section(s) above rather than appending a change
  log at the bottom.
- The public home and legal pages must always be readable without JavaScript,
  cookies, or login, and must show the app name `Medbl` in Latin script.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
