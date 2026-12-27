import { PoemCardSkeleton } from "@/components/page-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function ArticleLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Skeleton className="mb-4 h-5 w-56" />
      <Skeleton className="mb-6 h-10 w-3/4" />
      <div className="space-y-4">
        {Array.from({ length: 9 }, (_, index) => (
          <Skeleton key={index} className="h-5 w-full" />
        ))}
      </div>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <PoemCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
