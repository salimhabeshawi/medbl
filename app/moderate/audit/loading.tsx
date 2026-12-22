import { Skeleton } from "@/components/ui/skeleton";

export default function ModerateAuditLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-80" />
      <div className="space-y-3 pt-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-18 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
