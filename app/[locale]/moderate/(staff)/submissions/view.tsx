"use client";

import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { Button } from "@/components/ui/button";
import { queueHref } from "@/lib/paging";
import { DashboardHeader } from "@/components/dashboard/parts";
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
      <DashboardHeader
        title={
          count === undefined ? (
            <T ns="Moderate" k="pendingHeading" />
          ) : (
            <T ns="Moderate" k="pendingSubmissions" values={{ count }} />
          )
        }
        intro={<T ns="Moderate" k="submissionsIntro" />}
      >
        {repeats > 0 || onlyRepeats ? (
          <nav className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
            {[false, true].map((only) => (
              <Button key={String(only)} asChild size="sm" variant={only === onlyRepeats ? "default" : "ghost"}>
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
      </DashboardHeader>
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
    <ul className="flex flex-col gap-6">
      {items.map((item) => (
        <SubmissionReview key={item.id} {...item} categories={categories} />
      ))}
    </ul>
  );
}
