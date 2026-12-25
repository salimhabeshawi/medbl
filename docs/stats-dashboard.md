# Stats dashboard

`/moderate/stats` is for the super admin only; everyone else gets a 404. Pages are server components that call the RPCs below with the signed-in session. There is no public stats endpoint, no shared cache, and no service-role key. Responses are `private, no-store`.

## Charts and their data

| Page | Chart | RPC |
|---|---|---|
| Overview | Figure cards | `stats_kpis`, with sparklines from the series RPCs |
| Overview | What changed | `lib/stats/insights.ts`, from data already on the page |
| Overview | Reading, sign-ups, submissions | `stats_activity_series`, `stats_signups_series`, `stats_submissions_series` |
| Growth | New users | `stats_signups_series` |
| Growth | Growth over time | `stats_growth_cumulative` |
| Growth | Sign-up to approved poem | `stats_funnel` |
| Growth | Weekly retention | `stats_cohorts` |
| Content | Top poems, top poets | `stats_top_poems`, `stats_top_poets` |
| Content | Category mix | `stats_category_mix` |
| Content | Own or another poet's poem | `stats_submissions_series` |
| Content | Poems published | `stats_growth_cumulative` |
| Engagement | Views, shares, favorites; active users | `stats_activity_series` |
| Engagement | Daily, weekly, monthly users | `stats_stickiness` (daily, 400 days at most) |
| Engagement | When people read | `stats_heatmap_weekday_hour` |
| Moderation | Figures, queue age, moderator activity | `stats_moderation` |
| Moderation | Submissions, queue size | `stats_submissions_series` |
| Moderation | Reports | `stats_reports_series` |
| Health | Content checks; capacity | `stats_content_health`; `stats_capacity` |

## Rules

- Days, weeks (starting Monday), months, and years are in Addis Ababa time and the Gregorian calendar. Ranges are half-open, with at most 400 buckets.
- The URL holds the range (`g`, `preset`, `from`, `to`, `compare`). `lib/stats/range.ts` validates it and falls back to the last 30 days.
- d3 (`d3-scale` and `d3-shape` only) computes geometry; React renders the SVG.
- Colors come from the `--chart-1` to `--chart-5` tokens, whose steps were checked for color-blind separation and contrast in both themes. Each series also has its own dash pattern.
- Every chart sits in `ChartFrame`, which supplies the table view and the CSV from the same rows. `toCsv` neutralizes cells that start with `=`, `+`, `-`, or `@`.
- RPC results never contain an email or a user id. Moderators appear by poet name or by number.

## What the numbers leave out

- Views, shares, and active users exist only from the day tracking started, which the Engagement page shows.
- Cancelled submissions, removed favorites, and reports on removed poems are deleted rows, so they are not counted.
- Opening a poem is anonymous, so it cannot be a step in the sign-up funnel.

## Add a chart

1. Add or extend a `stats_*` function in a **new** migration. Call `public.stats_guard()` first, pin `search_path = ''`, revoke from `public` and `anon`, and grant to `authenticated`. Add assertions to `supabase/tests/003_stats.sql`.
2. Add its row type to `lib/stats/types.ts` and load it in the page with `statsRpc`, inside a `StatsBlock`.
3. Render it in `components/stats/sections/` inside a `ChartFrame`, and update the matching skeleton.
4. Add text to the `Stats` namespace in both message files.
5. Check it at 375, 768, and 1280 px in both themes. `/dev/charts` shows the whole kit in development.

## Counter size

`poem_view_daily` and `poem_share_daily` hold one row per poem per active day, `user_activity_daily` one per person per active day, and `poem_view_hourly` 24 per day. A thousand poems read every day is about 365,000 view rows a year. The Health page shows the largest tables. If space runs short, old rows can be deleted; the affected period then reads as zero:

```sql
delete from public.user_activity_daily where day < current_date - interval '2 years';
```

## Tests

- `npm test`: ranges, insights, chart geometry, CSV.
- `supabase test db`: access and figures.
- `npm run test:e2e`: needs a running local Supabase stack and `psql`. It **wipes that local database** and refuses any other host. Set `E2E_CHROMIUM_PATH` to use an installed Chromium.
