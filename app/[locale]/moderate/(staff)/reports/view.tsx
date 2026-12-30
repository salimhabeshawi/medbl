"use client";

import { DashboardHeader } from "@/components/dashboard/parts";
import { T } from "@/components/i18n/localized";
import { ReportReview } from "@/components/report-review";

/** Heading of the reports, shared by the page and its loading state. */
export function ReportsFrame({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <DashboardHeader
        title={<T ns="Moderate" k="reportsHeadingSimple" />}
        intro={<T ns="Moderate" k="reportChoiceDesc" />}
      />
      {children}
    </div>
  );
}

export type ReportItem = React.ComponentProps<typeof ReportReview>;

export function ReportList({ items }: { items: ReportItem[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <ReportReview key={item.id} {...item} />
      ))}
    </ul>
  );
}
