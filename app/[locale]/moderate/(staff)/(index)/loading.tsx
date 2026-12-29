import { LoadingView } from "@/components/skeletonize";
import { outlineOf } from "@/lib/outline";
import { listCategories } from "@/lib/public/data";
import { OverviewSkeleton } from "./overview-skeleton";

export default async function OverviewLoading() {
  const categories = await listCategories().catch(() => []);
  return (
    <LoadingView>
      <OverviewSkeleton categories={outlineOf(categories)} />
    </LoadingView>
  );
}
