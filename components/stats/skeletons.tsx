import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Axis ghost lines, the shape of a chart that has not been drawn yet. */
export function ChartGhost() {
  return (
    <div className="flex h-60 flex-col justify-between pb-6 pl-11" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="border-t border-border/60" />
      ))}
    </div>
  );
}

export function ChartCardSkeleton() {
  return (
    <Card className="border-border shadow-none">
      <CardContent className="p-4 sm:p-5">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="mt-2 mb-4 h-4 w-56 max-w-full" />
        <ChartGhost />
      </CardContent>
    </Card>
  );
}

export function KpiGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {Array.from({ length: 10 }, (_, i) => (
        <Card key={i} className="border-border shadow-none">
          <CardContent className="p-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="mt-2 h-8 w-16" />
            <Skeleton className="mt-2 h-4 w-14" />
            <Skeleton className="mt-3 h-8 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** Two-column chart grid; `wide` cards span both columns, as in the sections. */
export function ChartGridSkeleton({ wide = 0, count }: { wide?: number; count: number }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={i < wide ? "lg:col-span-2" : undefined}>
          <ChartCardSkeleton />
        </div>
      ))}
    </div>
  );
}
