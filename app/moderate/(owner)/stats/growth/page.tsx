import { GrowthSection } from "@/components/stats/sections/growth";
import { ChartGridSkeleton } from "@/components/stats/skeletons";
import { StatsBlock } from "@/components/stats/stats-block";
import { StatsAsOf } from "@/components/stats/stats-status";
import { statsPage, type StatsPageProps } from "@/lib/stats/page";
import { statsRpc } from "@/lib/stats/queries";
import type { CohortRow, FunnelRow, GrowthRow, SignupsRow } from "@/lib/stats/types";

export const dynamic = "force-dynamic";

export default async function StatsGrowthPage(props: StatsPageProps) {
  const { range, span, buckets, asOf } = await statsPage(props);
  return (
    <>
      <StatsBlock
        fallback={<ChartGridSkeleton wide={1} count={3} />}
        load={() =>
          Promise.all([
            statsRpc<SignupsRow[]>("stats_signups_series", buckets),
            statsRpc<GrowthRow[]>("stats_growth_cumulative", buckets),
            statsRpc<FunnelRow[]>("stats_funnel", span),
            statsRpc<CohortRow[]>("stats_cohorts", { p_weeks: 12 }),
          ])
        }
        render={([signups, growth, funnel, cohorts]) => (
          <GrowthSection signups={signups} growth={growth} funnel={funnel} cohorts={cohorts} granularity={range.granularity} />
        )}
      />
      <StatsAsOf iso={asOf} />
    </>
  );
}
