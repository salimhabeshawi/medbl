"use client";

import { BackLink } from "@/components/back-link";
import type { CategorySelectRecord } from "@/components/category-select";
import { T } from "@/components/i18n/localized";
import { SubmissionReview } from "@/components/submission-review";

/** Heading of the queue, shared by the page and its loading state. */
export function QueueFrame({ count, children }: { count?: number; children: React.ReactNode }) {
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
