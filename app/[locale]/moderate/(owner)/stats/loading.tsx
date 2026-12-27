import { ChartCardSkeleton, KpiGridSkeleton } from "@/components/stats/skeletons";

export default function StatsLoading() {
  return (
    <>
      <KpiGridSkeleton />
      <div className="mt-4"><ChartCardSkeleton /></div>
    </>
  );
}
