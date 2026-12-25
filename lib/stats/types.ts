/** Row shapes returned by the super-admin stats RPCs (aggregates only). */
export type KpiRow = {
  metric: string;
  current_value: number | null;
  previous_value: number | null;
  delta_pct: number | null;
};
export type SignupsRow = { bucket: string; email: number; google: number; other: number; total: number };
export type GrowthRow = { bucket: string; users: number; poems: number; poets: number };
export type ActivityRow = {
  bucket: string;
  views: number;
  shares: number;
  favorites: number;
  active_users: number;
};
export type SubmissionsRow = {
  bucket: string;
  received: number;
  approved: number;
  rejected: number;
  pending_at_end: number;
  own_poem: number;
  other_poet: number;
};
export type ReportsRow = { bucket: string; opened: number; resolved: number; open_at_end: number };
export type StickinessRow = { bucket: string; dau: number; wau: number; mau: number; ratio: number };
export type FunnelRow = { step: number; stage: string; users: number; pct_of_signups: number };
export type CohortRow = {
  cohort_week: string;
  cohort_size: number;
  week_offset: number;
  active_users: number;
};
export type HeatmapRow = { weekday: number; hour: number; views: number };
export type TopPoemRow = {
  poem_id: string;
  poem_number: number;
  title: string;
  poet_name_am: string;
  poet_name_en: string | null;
  value: number;
};
export type TopPoetRow = {
  poet_id: string;
  poet_name_am: string;
  poet_name_en: string | null;
  value: number;
};
export type CategoryRow = {
  category_name_am: string | null;
  category_name_en: string | null;
  poems: number;
  views: number;
  favorites: number;
};
export type ModerationStats = {
  pending: number;
  ages: { under_1d: number; d1_3: number; d3_7: number; over_7d: number };
  review_median_hours: number | null;
  review_p90_hours: number | null;
  approval_rate: number | null;
  report_median_hours: number | null;
  moderators: {
    number: number;
    poet_name_am: string | null;
    poet_name_en: string | null;
    reviewed: number;
    resolved: number;
  }[];
};
export type HealthRow = { check_key: string; value: number | null };
export type CapacityStats = {
  db_bytes: number;
  db_limit_bytes: number;
  auth_users: number;
  mau_limit: number;
  tables: { name: string; bytes: number }[];
};
export type StatsMeta = { tracking_since: string | null; first_data_on: string | null };

export const POEM_METRICS = ["views", "favorites", "shares", "favorite_rate"] as const;
export const POET_METRICS = [
  "views",
  "favorites",
  "shares",
  "poems_count",
  "avg_favorites_per_poem",
] as const;
export type PoemMetric = (typeof POEM_METRICS)[number];
export type PoetMetric = (typeof POET_METRICS)[number];
