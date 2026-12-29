"use client";

import { useSearchParams } from "next/navigation";
import { T } from "@/components/i18n/localized";

/** Why someone who wanted to submit their own poem is on the profile page. */
export function SubmitRedirectNotice() {
  if (!useSearchParams().get("redirect")?.startsWith("/submit")) return null;
  return (
    <p className="mb-8 rounded-lg border border-primary/25 bg-accent/40 px-4 py-4 text-sm leading-6 text-foreground">
      <T ns="Profile" k="redirectNotice" />
    </p>
  );
}
