"use client";

import { useSearchParams } from "next/navigation";
import { LocalizedEmptyState } from "@/components/i18n/localized";
import { recallShape } from "@/components/remembered-shape";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
import { useStaff } from "@/components/staff-context";
import { sampleSubmission } from "@/lib/sample-shapes";
import { QueueFrame, ReviewList, type ReviewItem } from "./view";

export default function SubmissionsLoading() {
  const { pendingSubmissions } = useStaff();
  const onlyRepeats = useSearchParams().get("show") === "repeats";
  // How many look like repeats is only known to the server.
  const count = onlyRepeats ? null : pendingSubmissions;
  const seen = recallShape<ReviewItem[]>("review-queue") ?? [];
  return (
    <LoadingView>
      <QueueFrame count={count ?? undefined} onlyRepeats={onlyRepeats}>
        {count === null ? (
          <LoadingBlock />
        ) : count === 0 ? (
          <LocalizedEmptyState ns="Moderate" titleKey="queueClear" descKey="queueClearDesc" />
        ) : (
          <Blank>
            <ReviewList
              items={Array.from(
                { length: Math.min(count, 5) },
                (_, index) => seen[index] ?? { ...sampleSubmission, id: String(index) },
              )}
              categories={[]}
            />
          </Blank>
        )}
      </QueueFrame>
    </LoadingView>
  );
}
