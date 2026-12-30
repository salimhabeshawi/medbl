import { LoadingView } from "@/components/skeletonize";
import { OverviewSkeleton } from "./overview-skeleton";

export default function OverviewLoading() {
  return (
    <LoadingView>
      <OverviewSkeleton />
    </LoadingView>
  );
}
