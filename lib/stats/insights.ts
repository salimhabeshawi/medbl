import type { Granularity } from "./range";
import type { ActivityRow, CategoryRow, HeatmapRow, KpiRow, ModerationStats } from "./types";

/**
 * Plain-language observations. Each returns a message key and raw values, so
 * wording and number formats stay in the translations. They state what the
 * numbers show and never suggest a cause.
 */
export type Insight =
  | { key: "moverUp" | "moverDown"; metric: string; pct: number }
  | { key: "bestBucket"; bucket: string; count: number; granularity: Granularity }
  | { key: "categoryGrowth"; nameAm: string | null; nameEn: string | null; pct: number }
  | { key: "busiestHour"; weekday: number; hour: number }
  | { key: "slowQueue" | "waitingQueue"; count: number }
  | { key: "queueClear" }
  | { key: "newUsers"; count: number };

/** Below this, a percentage change is noise ("up 100%" from 1 to 2). */
const MIN_PREVIOUS = 5;
const MIN_CHANGE_PCT = 10;
const MOVER_METRICS = [
  "new_users",
  "active_users",
  "new_poems",
  "views",
  "shares",
  "favorites",
  "submissions",
];

export function moverInsights(kpis: KpiRow[], limit = 2): Insight[] {
  return kpis
    .filter(
      (kpi) =>
        MOVER_METRICS.includes(kpi.metric) &&
        kpi.delta_pct !== null &&
        (kpi.previous_value ?? 0) >= MIN_PREVIOUS &&
        Math.abs(kpi.delta_pct) >= MIN_CHANGE_PCT,
    )
    .sort((a, b) => Math.abs(b.delta_pct!) - Math.abs(a.delta_pct!))
    .slice(0, limit)
    .map((kpi) => ({
      key: kpi.delta_pct! > 0 ? "moverUp" : "moverDown",
      metric: kpi.metric,
      pct: Math.abs(kpi.delta_pct!),
    }));
}

export function bestBucketInsight(activity: ActivityRow[], granularity: Granularity): Insight | null {
  const best = activity.reduce<ActivityRow | null>(
    (top, row) => (row.views > (top?.views ?? 0) ? row : top),
    null,
  );
  if (!best || activity.length < 2) return null;
  return { key: "bestBucket", bucket: best.bucket, count: best.views, granularity };
}

export function categoryInsight(current: CategoryRow[], previous: CategoryRow[]): Insight | null {
  const id = (row: CategoryRow) => `${row.category_name_en}|${row.category_name_am}`;
  const before = new Map(previous.map((row) => [id(row), row.views]));
  let best: { row: CategoryRow; pct: number } | null = null;
  for (const row of current) {
    const base = before.get(id(row)) ?? 0;
    if (base < MIN_PREVIOUS || (!row.category_name_am && !row.category_name_en)) continue;
    const pct = Math.round((100 * (row.views - base)) / base);
    if (pct >= MIN_CHANGE_PCT && pct > (best?.pct ?? 0)) best = { row, pct };
  }
  return (
    best && {
      key: "categoryGrowth",
      nameAm: best.row.category_name_am,
      nameEn: best.row.category_name_en,
      pct: best.pct,
    }
  );
}

export function busiestCell(heatmap: HeatmapRow[]): HeatmapRow | null {
  return heatmap.reduce<HeatmapRow | null>(
    (top, cell) => (cell.views > (top?.views ?? 0) ? cell : top),
    null,
  );
}

export function queueInsight(moderation: Pick<ModerationStats, "pending" | "ages">): Insight {
  if (moderation.ages.over_7d > 0) return { key: "slowQueue", count: moderation.ages.over_7d };
  if (moderation.pending > 0) return { key: "waitingQueue", count: moderation.pending };
  return { key: "queueClear" };
}

export function buildInsights(input: {
  kpis: KpiRow[];
  activity: ActivityRow[];
  categories: CategoryRow[];
  previousCategories: CategoryRow[];
  heatmap: HeatmapRow[];
  moderation: Pick<ModerationStats, "pending" | "ages">;
  granularity: Granularity;
  compare: boolean;
}): Insight[] {
  const busiest = busiestCell(input.heatmap);
  const newUsers = input.kpis.find((kpi) => kpi.metric === "new_users")?.current_value ?? 0;
  const found: (Insight | null)[] = [
    ...(input.compare ? moverInsights(input.kpis) : []),
    bestBucketInsight(input.activity, input.granularity),
    input.compare ? categoryInsight(input.categories, input.previousCategories) : null,
    busiest && { key: "busiestHour", weekday: busiest.weekday, hour: busiest.hour },
    queueInsight(input.moderation),
    { key: "newUsers", count: newUsers },
  ];
  return found.filter((item): item is Insight => item !== null).slice(0, 6);
}
