import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function PoemCardSkeleton() {
  return (
    <Card className="border-border bg-card shadow-none">
      <CardHeader className="gap-3">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-8" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-12 rounded-full" />
            <Skeleton className="size-8 rounded-full" />
          </div>
        </div>
        <Skeleton className="h-5 w-3/4" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="flex flex-wrap gap-2 pt-1">
          <Skeleton className="h-5 w-20 rounded-4xl" />
          <Skeleton className="h-5 w-16 rounded-4xl" />
          <Skeleton className="h-5 w-14 rounded-4xl" />
        </div>
      </CardContent>
    </Card>
  );
}

export function PoetCardSkeleton() {
  return (
    <Card className="border-border bg-card py-0 shadow-none">
      <CardContent className="p-4">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="mt-1 h-4 w-1/2" />
        <div className="mt-3 flex items-start gap-2">
          <Skeleton className="size-4 shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Skeleton className="h-5 w-20 rounded-4xl" />
          <Skeleton className="h-5 w-16 rounded-4xl" />
          <Skeleton className="h-5 w-20 rounded-4xl" />
        </div>
      </CardContent>
    </Card>
  );
}

export function SubmissionCardSkeleton() {
  return (
    <Card className="border-primary/15 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Skeleton className="h-6 w-20 rounded-4xl" />
            <Skeleton className="size-8 rounded-full" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function ModerationSubmissionSkeleton() {
  return (
    <Card className="border-primary/15 py-0 shadow-sm">
      <CardHeader className="gap-3 border-b border-border/70 bg-accent/20 px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-24 rounded-4xl" />
          <Skeleton className="h-6 w-32 rounded-4xl" />
        </div>
        <Skeleton className="h-7 w-2/3" />
      </CardHeader>
      <CardContent className="space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        <Skeleton className="h-10 w-full rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <Skeleton className="h-px w-full" />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Skeleton className="h-10 w-full sm:w-32" />
          <Skeleton className="h-10 w-full sm:w-32" />
        </div>
      </CardContent>
    </Card>
  );
}

export function ReportCardSkeleton() {
  return (
    <Card className="border-primary/15 bg-card shadow-sm">
      <CardContent className="space-y-4 p-6">
        <div className="flex items-baseline justify-between gap-4">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-32 rounded-lg" />
      </CardContent>
    </Card>
  );
}

export function ModerationOverviewCardSkeleton() {
  return (
    <Card className="border-primary/15 shadow-sm">
      <CardContent className="space-y-4 p-6">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="h-10 w-20" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-4 w-28" />
      </CardContent>
    </Card>
  );
}

export function SubmissionFormSkeleton() {
  return (
    <div className="space-y-6">
      <Card className="border-primary/15 shadow-sm">
        <CardHeader className="border-b border-border/70 bg-accent/20">
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-11 w-40 rounded-lg" />
        </CardContent>
      </Card>
      <Card className="border-primary/15 shadow-sm">
        <CardHeader className="border-b border-border/70 bg-accent/20">
          <Skeleton className="h-6 w-36" />
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-10 w-40 rounded-lg" />
        </CardContent>
      </Card>
    </div>
  );
}

export function PoetDetailsSkeleton() {
  return (
    <Card className="border-primary/15 shadow-sm">
      <CardHeader className="border-b border-border/70 bg-accent/20">
        <Skeleton className="h-6 w-32" />
      </CardHeader>
      <CardContent className="space-y-5 pt-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
        <Skeleton className="h-11 w-48 rounded-lg" />
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-10 w-36 rounded-lg" />
      </CardContent>
    </Card>
  );
}

export function AccountFormSkeleton() {
  return (
    <Card className="border-primary/15 shadow-sm">
      <CardHeader className="border-b border-border/70 bg-accent/20">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="mt-2 h-4 w-64" />
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        <Skeleton className="h-11 w-full rounded-lg" />
        <Skeleton className="h-10 w-36 rounded-lg" />
      </CardContent>
    </Card>
  );
}

export function PasswordFormSkeleton() {
  return (
    <Card className="border-primary/15 shadow-sm">
      <CardHeader className="border-b border-border/70 bg-accent/20">
        <Skeleton className="h-6 w-44" />
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        <Skeleton className="h-11 w-full rounded-lg" />
        <Skeleton className="h-11 w-full rounded-lg" />
        <Skeleton className="h-10 w-36 rounded-lg" />
      </CardContent>
    </Card>
  );
}

/** Matches PoemListing, and the poet lists that share its layout. */
export function ListingSkeleton({ kind = "poems" }: { kind?: "poems" | "poets" }) {
  const CardSkeleton = kind === "poems" ? PoemCardSkeleton : PoetCardSkeleton;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <Skeleton className="mb-4 h-5 w-48" />
      <Skeleton className="mb-3 h-10 w-64" />
      <Skeleton className="mb-8 h-5 w-full max-w-md" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 12 }, (_, index) => (
          <CardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

/** Matches the index pages made of groups of links. */
export function LinkGroupsSkeleton({ groups = 3 }: { groups?: number }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <Skeleton className="mb-4 h-5 w-40" />
      <Skeleton className="mb-3 h-10 w-64" />
      <Skeleton className="mb-8 h-5 w-full max-w-md" />
      {Array.from({ length: groups }, (_, group) => (
        <section key={group} className="mb-10">
          <Skeleton className="mb-4 h-8 w-48" />
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-9 w-20 rounded-lg" />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Matches the pages that list poems with some of their lines. */
export function EndingSkeleton() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Skeleton className="mb-4 h-5 w-48" />
      <Skeleton className="mb-3 h-10 w-72 max-w-full" />
      <Skeleton className="mb-6 h-5 w-24" />
      <div className="mb-8 flex flex-wrap gap-3">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-9 w-16 rounded-lg" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-40 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
