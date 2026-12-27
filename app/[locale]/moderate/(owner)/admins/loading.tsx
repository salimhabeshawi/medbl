import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ModeratorsLoading() {
  return (
    <div>
      <Skeleton className="mb-6 h-4 w-28" />
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-3 mb-6 h-4 w-full max-w-lg" />
      <Skeleton className="h-11 w-full max-w-xl rounded-lg" />
      <Skeleton className="mt-10 mb-4 h-6 w-48" />
      <ul className="flex flex-col gap-3">
        {Array.from({ length: 3 }, (_, i) => (
          <li key={i}>
            <Card className="border-border shadow-none">
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-3">
                  <Skeleton className="size-9 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
                <Skeleton className="h-9 w-full sm:w-72" />
                <Skeleton className="h-8 w-full sm:w-24" />
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
