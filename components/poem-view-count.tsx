"use client";

import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";

/** Plain text with an icon: it cannot be clicked, so it must not look like a button. */
export function PoemViewCount({ viewCount }: { viewCount: number }) {
  const tPoems = useTranslations("Poems");

  return (
    <span
      className="pointer-events-none inline-flex h-8 items-center gap-1.5 px-1 text-xs font-medium text-muted-foreground tabular-nums"
      aria-label={tPoems("viewsCount", { count: viewCount })}
    >
      <Eye className="size-4" aria-hidden="true" />
      {viewCount}
    </span>
  );
}
