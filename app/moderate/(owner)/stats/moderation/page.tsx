import { ModerationSection } from "@/components/stats/sections/moderation";
import { ChartGridSkeleton } from "@/components/stats/skeletons";
import { StatsBlock } from "@/components/stats/stats-block";
import { StatsAsOf } from "@/components/stats/stats-status";
import { statsPage, type StatsPageProps } from "@/lib/stats/page";
import { statsRpc } from "@/lib/stats/queries";
import type { ModerationStats, ReportsRow, SubmissionsRow } from "@/lib/stats/types";

export const dynamic = "force-dynamic";

export default async function StatsModerationPage(props: StatsPageProps) {
  const { range, span, buckets, asOf } = await statsPage(props);
  return (
    <>
      <StatsBlock
        fallback={<ChartGridSkeleton count={4} />}
        load={() =>
          Promise.all([
            statsRpc<ModerationStats>("stats_moderation", span),
            statsRpc<SubmissionsRow[]>("stats_submissions_series", buckets),
            statsRpc<ReportsRow[]>("stats_reports_series", buckets),
          ])
        }
        render={([stats, submissions, reports]) => (
          <ModerationSection stats={stats} submissions={submissions} reports={reports} granularity={range.granularity} />
        )}
      />
      <StatsAsOf iso={asOf} />
    </>
  );
}
