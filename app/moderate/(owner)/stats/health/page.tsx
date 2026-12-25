import { HealthSection } from "@/components/stats/sections/health";
import { ChartGridSkeleton } from "@/components/stats/skeletons";
import { StatsBlock } from "@/components/stats/stats-block";
import { StatsAsOf } from "@/components/stats/stats-status";
import { statsPage, type StatsPageProps } from "@/lib/stats/page";
import { statsRpc } from "@/lib/stats/queries";
import type { CapacityStats, HealthRow } from "@/lib/stats/types";

export const dynamic = "force-dynamic";

export default async function StatsHealthPage(props: StatsPageProps) {
  const { asOf } = await statsPage(props);
  return (
    <>
      <StatsBlock
        fallback={<ChartGridSkeleton count={4} />}
        load={() =>
          Promise.all([
            statsRpc<HealthRow[]>("stats_content_health"),
            statsRpc<CapacityStats>("stats_capacity"),
          ])
        }
        render={([checks, capacity]) => <HealthSection checks={checks} capacity={capacity} />}
      />
      <StatsAsOf iso={asOf} />
    </>
  );
}
