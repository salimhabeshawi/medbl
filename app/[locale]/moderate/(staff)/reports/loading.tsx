"use client";

import { LocalizedEmptyState } from "@/components/i18n/localized";
import { recallShape } from "@/components/remembered-shape";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
import { useStaff } from "@/components/staff-context";
import { sampleReport } from "@/lib/sample-shapes";
import { ReportList, ReportsFrame, type ReportItem } from "./view";

export default function ReportsLoading() {
  const { openReports: count } = useStaff();
  const seen = recallShape<ReportItem[]>("open-reports") ?? [];
  return (
    <LoadingView>
      <ReportsFrame>
        {count === null ? (
          <LoadingBlock />
        ) : count === 0 ? (
          <LocalizedEmptyState ns="Moderate" titleKey="noOpenReports" descKey="noOpenReportsDesc" />
        ) : (
          <Blank>
            <ReportList
              items={Array.from(
                { length: Math.min(count, 12) },
                (_, index) => seen[index] ?? { ...sampleReport, id: String(index) },
              )}
            />
          </Blank>
        )}
      </ReportsFrame>
    </LoadingView>
  );
}
