import { KpiSection, TrendsSection } from "@/components/stats/sections/overview";
import { ChartCardSkeleton, KpiGridSkeleton } from "@/components/stats/skeletons";
import { StatsBlock } from "@/components/stats/stats-block";
import { StatsAsOf } from "@/components/stats/stats-status";
import { buildInsights } from "@/lib/stats/insights";
import { statsPage, type StatsPageProps } from "@/lib/stats/page";
import { statsRpc } from "@/lib/stats/queries";
import { previousRange, rpcRange } from "@/lib/stats/range";
import type {
  ActivityRow,
  CategoryRow,
  GrowthRow,
  HeatmapRow,
  KpiRow,
  ModerationStats,
  ReportsRow,
  SignupsRow,
  SubmissionsRow,
} from "@/lib/stats/types";

export const dynamic = "force-dynamic";

export default async function StatsOverviewPage(props: StatsPageProps) {
  const { range, span, buckets, asOf } = await statsPage(props);
  // Started once and shared by both blocks below.
  const series = Promise.all([
    statsRpc<ActivityRow[]>("stats_activity_series", buckets),
    statsRpc<SignupsRow[]>("stats_signups_series", buckets),
    statsRpc<SubmissionsRow[]>("stats_submissions_series", buckets),
  ]);
  // Each block reports the failure itself; this only prevents an unhandled one.
  series.catch(() => {});

  return (
    <>
      <StatsBlock
        fallback={<KpiGridSkeleton />}
        load={() =>
          Promise.all([
            series,
            statsRpc<KpiRow[]>("stats_kpis", span),
            statsRpc<GrowthRow[]>("stats_growth_cumulative", buckets),
            statsRpc<ReportsRow[]>("stats_reports_series", buckets),
            statsRpc<CategoryRow[]>("stats_category_mix", span),
            statsRpc<CategoryRow[]>("stats_category_mix", rpcRange(previousRange(range))),
            statsRpc<HeatmapRow[]>("stats_heatmap_weekday_hour", span),
            statsRpc<ModerationStats>("stats_moderation", span),
          ])
        }
        render={([[activity, , submissions], kpis, growth, reports, categories, previousCategories, heatmap, moderation]) => (
          <KpiSection
            kpis={kpis}
            compare={range.compare}
            insights={buildInsights({
              kpis,
              activity,
              categories,
              previousCategories,
              heatmap,
              moderation,
              granularity: range.granularity,
              compare: range.compare,
            })}
            sparks={{
              total_users: growth.map((row) => row.users),
              total_poems: growth.map((row) => row.poems),
              total_poets: growth.map((row) => row.poets),
              active_users: activity.map((row) => row.active_users),
              views: activity.map((row) => row.views),
              shares: activity.map((row) => row.shares),
              favorites: activity.map((row) => row.favorites),
              submissions: submissions.map((row) => row.received),
              approval_rate: submissions
                .filter((row) => row.approved + row.rejected > 0)
                .map((row) => (100 * row.approved) / (row.approved + row.rejected)),
              open_reports: reports.map((row) => row.open_at_end),
            }}
          />
        )}
      />
      <div className="mt-4">
        <StatsBlock
          fallback={<ChartCardSkeleton />}
          load={() => series}
          render={([activity, signups, submissions]) => (
            <TrendsSection series={{ activity, signups, submissions }} granularity={range.granularity} />
          )}
        />
      </div>
      <StatsAsOf iso={asOf} />
    </>
  );
}
