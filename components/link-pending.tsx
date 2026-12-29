"use client";

import { useLinkStatus } from "next/link";
import { cn } from "cn";
import { LoadingSpinner } from "@/components/loading-spinner";

/**
 * Inside a <Link>: a small spinner while the page behind it is on its way. Needed
 * where the target cannot show its skeleton at once.
 */
export function LinkPending({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span
      className={cn(
        "link-pending pointer-events-none absolute bottom-3 right-3 z-20 rounded-full bg-card p-1 text-primary",
        className,
      )}
    >
      <LoadingSpinner className="size-4" />
    </span>
  );
}
