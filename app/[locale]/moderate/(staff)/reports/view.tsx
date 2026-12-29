"use client";

import { BackLink } from "@/components/back-link";
import { T } from "@/components/i18n/localized";
import { ReportReview } from "@/components/report-review";

/** Heading of the reports, shared by the page and its loading state. */
export function ReportsFrame({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <BackLink fallbackHref="/moderate"><T ns="Moderate" k="backModeration" /></BackLink>
      <h2 className="mb-6 font-serif text-2xl font-semibold">
        <T ns="Moderate" k="reportsHeadingSimple" />
      </h2>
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
