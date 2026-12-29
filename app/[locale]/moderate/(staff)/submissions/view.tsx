"use client";

import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { Button } from "@/components/ui/button";
import { queueHref } from "@/lib/paging";
import { BackLink } from "@/components/back-link";
import type { CategorySelectRecord } from "@/components/category-select";
import { T } from "@/components/i18n/localized";
import { SubmissionReview } from "@/components/submission-review";

/** Heading of the queue, shared by the page and its loading state. */
export function QueueFrame({
  count,
  repeats = 0,
  onlyRepeats = false,
  children,
}: {
  count?: number;
  /** How many of the waiting poems look like repeats. */
  repeats?: number;
  onlyRepeats?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <BackLink fallbackHref="/moderate"><T ns="Moderate" k="backModeration" /></BackLink>
      <h2 className="mb-6 font-serif text-2xl font-semibold">
        {count === undefined ? (
          <T ns="Moderate" k="pendingHeading" />
        ) : (
          <T ns="Moderate" k="pendingSubmissions" values={{ count }} />
        )}
      </h2>
      {repeats > 0 || onlyRepeats ? (
        <nav className="-mt-2 mb-6 flex flex-wrap gap-2">
          {[false, true].map((only) => (
            <Button key={String(only)} asChild size="sm" variant={only === onlyRepeats ? "default" : "outline"}>
              <Link
                href={queueHref(only, 1)}
                aria-current={only === onlyRepeats ? "true" : undefined}
                className="relative"
              >
                {only ? (
                  <T ns="Repeats" k="showRepeats" values={{ count: repeats }} />
                ) : (
                  <T ns="Repeats" k="showAll" />
                )}
                <LinkPending />
              </Link>
            </Button>
          ))}
        </nav>
      ) : null}
      {children}
    </div>
  );
}

export type ReviewItem = Omit<React.ComponentProps<typeof SubmissionReview>, "categories">;

export function ReviewList({
  items,
  categories,
}: {
  items: ReviewItem[];
  categories: CategorySelectRecord[];
}) {
  return (
    <ul className="flex flex-col gap-4 sm:gap-5">
      {items.map((item) => (
        <SubmissionReview key={item.id} {...item} categories={categories} />
      ))}
    </ul>
  );
}
