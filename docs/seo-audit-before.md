# SEO audit before the change

Taken on 27 December 2026 from commit 6433172, with `scripts/seo-page-table.mjs`
against a production build on a local computer with test data. Every page was
read as a crawler reads it: no cookies, no JavaScript. The same table after the
change is in [seo-audit-after.md](seo-audit-after.md).

| Page | URL | Status | Title | Description | Canonical | h1 | lang | Robots | JSON-LD | Main text in HTML | TTFB first / warm (ms) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Landing | `/` | 200 | Medbl — Amharic Poetry Collection | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | yes | 68 / 18 |
| Home | `/home` | 200 | Medbl — Amharic Poetry Collection | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 0 | am | index | — | yes | 30 / 23 |
| Poems list | `/poems` | 200 | Poems \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | yes | 12 / 13 |
| Poems page 2 | `/poems?page=2` | 200 | Poems \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | yes | 70 / 17 |
| Poem | `/poems/00000000-0000-4000-a000-000000000007` | 200 | የፍቅር ግጥም 7 \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 0 | am | index | — | yes | 12 / 13 |
| Poet | `/poets/00000000-0000-4000-9000-000000000008` | 200 | ገጣሚ 8 \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | yes | 18 / 13 |
| Poets list | `/poets` | 200 | Poets \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | yes | 11 / 11 |
| Category | `/poems?category=7bebea2d-bd0a-4415-9f5a-25a02bafc79b` | 200 | Poems \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | yes | 15 / 14 |
| Search | `/poems?q=ግጥም` | 200 | Poems \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | yes | 12 / 12 |
| Favorites | `/favorites` | 200 | My favorites \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 0 | am | noindex, nofollow; header: noindex, nofollow, noarchive | — | — | 11 / 12 |
| Profile | `/profile` | 200 | Your profile \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 0 | am | noindex, nofollow; header: noindex, nofollow, noarchive | — | — | 23 / 12 |
| My submissions | `/my-submissions` | 200 | My submissions \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 0 | am | noindex, nofollow; header: noindex, nofollow, noarchive | — | — | 27 / 15 |
| Submit | `/submit` | 200 | Submit a poem \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 0 | am | noindex, nofollow; header: noindex, nofollow, noarchive | — | — | 13 / 10 |
| Log in | `/login` | 200 | Medbl — Amharic Poetry Collection | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | — | 12 / 12 |
| Sign up | `/signup` | 200 | Medbl — Amharic Poetry Collection | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | — | 17 / 14 |
| Moderation | `/moderate` | 307 → /login?error=Please log in to access moderation. | Moderation \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 0 | — | noindex, nofollow; header: noindex, nofollow, noarchive | — | — | 24 / 17 |
| Terms | `/terms` | 200 | የአገልግሎት ውሎች \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | — | 12 / 11 |
| Privacy | `/privacy` | 200 | የግላዊነት መመሪያ \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | index | — | — | 22 / 12 |
| Saved | `/saved` | 200 | Saved poems \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 2 | am | noindex, nofollow; header: noindex, nofollow, noarchive | — | — | 11 / 11 |
| Unknown page | `/nope` | 404 | Medbl — Amharic Poetry Collection | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 1 | am | noindex | — | — | 36 / 17 |
| Unknown poem | `/poems/00000000-0000-4000-8000-000000000000` | 200 | Poem \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 0 | am | noindex | — | — | 12 / 17 |
| Unknown poet | `/poets/00000000-0000-4000-8000-000000000000` | 200 | Poet \| Medbl | Medbl is a community collection of Amharic poetry where visitors can read, discover, and share poems attributed to real poets. | — | 0 | am | noindex | — | — | 14 / 14 |

## What was wrong

- Every page had the same English description, and most titles were in English.
- No page had a canonical address, structured data, or its own share image.
- The app home, the poem pages, and the account pages had no `h1`; `/saved` had two.
- Unknown poems and poets answered 200 instead of 404.
- Poem addresses held a database id, which says nothing to a reader or a search
  engine.
- Log-in and sign-up pages could be indexed.
- The sitemap listed 6 pages and not a single poem or poet, all dated "now".
- There were no category pages, no feed, and no way to find a poem by a line
  spelled differently.

## Live site (www.medbl.et), before

| Page | Time to first byte | Cache |
|---|---|---|
| Landing | 1.64–2.39 s | never stored |
| App home | 1.05 s | never stored |
| Poems list | 0.88 s | never stored |
| Poets list | 0.85 s | never stored |
| Poem | 0.80–0.82 s | never stored |

The pages ran in Washington (iad1) while the database is in Frankfurt.

## Lighthouse on a phone profile, before

Local production build, network and processor really slowed down (range of two runs).

| Page | Performance | LCP | CLS | Blocking time |
|---|---|---|---|---|
| Landing | 87–96 | 1.9 s | 0.034 | 160–440 ms |
| Poem | 81–85 | 2.5–2.6 s | 0 | 430–580 ms |
