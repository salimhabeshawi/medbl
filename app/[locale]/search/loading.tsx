import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function SearchLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Skeleton className="mb-3 h-10 w-40" />
      <Skeleton className="mb-6 h-5 w-full max-w-md" />
      <div className="flex gap-2">
        <Skeleton className="h-11 flex-1 rounded-lg" />
        <Skeleton className="h-11 w-12 rounded-lg sm:w-24" />
      </div>
      <Skeleton className="mb-4 mt-8 h-4 w-20" />
      <Skeleton className="mb-4 h-8 w-32" />
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, index) => (
          <Card key={index} className="border-border bg-card py-0 shadow-none">
            <CardContent className="space-y-2 p-4">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
