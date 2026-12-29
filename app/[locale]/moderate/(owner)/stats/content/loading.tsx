import { ContentTrendsSkeleton, LeaderboardSkeleton } from "@/components/stats/skeletons";

export default function StatsLoading() {
  return (
    <>
      <LeaderboardSkeleton />
      <ContentTrendsSkeleton />
    </>
  );
}
