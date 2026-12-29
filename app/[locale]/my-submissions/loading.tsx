"use client";

import { useSearchParams } from "next/navigation";
import { recallShape } from "@/components/remembered-shape";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
import { ResendSubmission } from "@/components/resend-submission";
import { SubmissionActions } from "@/components/submission-actions";
import {
  SubmissionCard,
  SubmissionFilters,
  SubmissionGrid,
  SubmissionsFrame,
  type SubmissionItem,
} from "./view";

type Shape = {
  items: SubmissionItem[];
  counts: React.ComponentProps<typeof SubmissionFilters>["counts"];
};

function Items() {
  const narrowed = useSearchParams().size > 0;
  const seen = recallShape<Shape>("my-submissions");
  if (narrowed || !seen) return <LoadingBlock />;
  return (
    <Blank>
      <SubmissionFilters
        status=""
        counts={seen.counts}
        filters={{
          categoryOptions: [],
          poetOptions: [],
          categoryValue: "",
          poetValue: "",
          sortValue: "date_desc",
        }}
      />
      <SubmissionGrid>
        {seen.items.map((item) => (
          <div key={item.id}>
            <SubmissionCard
              item={item}
              actions={
                <SubmissionActions submission={{ id: item.id, isOwnPoem: false }} categories={[]} />
              }
              resend={
                item.status === "rejected" ? (
                  <ResendSubmission submission={{ id: item.id, isOwnPoem: false }} categories={[]} />
                ) : null
              }
            />
          </div>
        ))}
      </SubmissionGrid>
    </Blank>
  );
}

export default function MySubmissionsLoading() {
  return (
    <LoadingView>
      <SubmissionsFrame>
        <Items />
      </SubmissionsFrame>
    </LoadingView>
  );
}
