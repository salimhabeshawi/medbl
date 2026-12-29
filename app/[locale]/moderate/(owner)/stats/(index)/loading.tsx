import { KpiSkeleton, TrendsSkeleton } from "@/components/stats/skeletons";

export default function StatsLoading() {
  return (
    <>
      <KpiSkeleton />
      <div className="mt-4"><TrendsSkeleton /></div>
    </>
  );
}
