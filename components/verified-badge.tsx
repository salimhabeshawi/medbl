"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";

/** The blue star with a tick after a verified poet's name. Its size follows the text. */
export function VerifiedBadge({ className }: { className?: string }) {
  const label = useTranslations("Poets")("verified");
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={label}
      className={cn("ms-1 inline-block size-[1.1em] shrink-0 align-[-0.2em] text-verified-poet", className)}
    >
      <title>{label}</title>
      <path
        fill="currentColor"
        d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
      />
      <path
        className="text-white"
        d="m8.5 12.2 2.4 2.4 4.7-4.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
