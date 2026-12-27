import { EngagementSection } from "@/components/stats/sections/engagement";
import { ChartGridSkeleton } from "@/components/stats/skeletons";
import { StatsBlock } from "@/components/stats/stats-block";
import { StatsAsOf, TrackingNotice } from "@/components/stats/stats-status";
import { statsPage, type StatsPageProps } from "@/lib/stats/page";
import { getStatsMeta, statsRpc } from "@/lib/stats/queries";
import { fitsBucketCap } from "@/lib/stats/range";
import type { ActivityRow, HeatmapRow, StickinessRow } from "@/lib/stats/types";

export const dynamic = "force-dynamic";

export default async function StatsEngagementPage(props: StatsPageProps) {
  const { range, span, buckets, asOf } = await statsPage(props);
  return (
    <>
      <StatsBlock
        fallback={<ChartGridSkeleton wide={1} count={3} />}
        load={() =>
          Promise.all([
            getStatsMeta(),
            statsRpc<ActivityRow[]>("stats_activity_series", buckets),
            // Always daily, so long ranges exceed the bucket cap.
            fitsBucketCap(range.from, range.to, "day")
              ? statsRpc<StickinessRow[]>("stats_stickiness", span)
              : null,
            statsRpc<HeatmapRow[]>("stats_heatmap_weekday_hour", span),
          ])
        }
        render={([meta, activity, stickiness, heatmap]) => (
          <>
            <TrackingNotice since={meta.tracking_since} />
            <EngagementSection activity={activity} stickiness={stickiness} heatmap={heatmap} granularity={range.granularity} />
          </>
        )}
      />
      <StatsAsOf iso={asOf} />
    </>
  );
}
