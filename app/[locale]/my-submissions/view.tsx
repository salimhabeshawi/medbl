"use client";

import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { LocalizedDate, LocalizedSubmissionPoet, T } from "@/components/i18n/localized";
import { ListFilters } from "@/components/list-filters";
import { BANNED_REASON } from "@/lib/removal";
import { REPEAT_REASON } from "@/lib/repeats";
import { PageTitle } from "@/components/skeletonize";
import { SubmissionStatusFilters } from "@/components/submission-status-filters";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

/** Heading of /my-submissions, shared by the page and its loading state. */
export function SubmissionsFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <BackLink fallbackHref="/home"><T ns="MySubmissions" k="back" /></BackLink>
      <div className="mb-10">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          <T ns="MySubmissions" k="eyebrow" />
        </p>
        <PageTitle className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="MySubmissions" k="title" />
        </PageTitle>
        <p className="text-sm leading-7 text-muted-foreground">
          <T ns="MySubmissions" k="subtitle" />
        </p>
      </div>

      <section>
        <h2 className="mb-4 font-serif text-2xl font-semibold">
          <T ns="MySubmissions" k="sectionTitle" />
        </h2>
        <Link
          href="/submit"
          className="mb-4 inline-flex text-sm font-medium text-primary hover:underline"
        >
          <T ns="MySubmissions" k="submitNew" />
        </Link>
        {children}
      </section>
    </div>
  );
}

export function SubmissionFilters({
  status,
  counts,
  filters,
}: {
  status: string;
  counts: React.ComponentProps<typeof SubmissionStatusFilters>["counts"];
  filters: Pick<
    React.ComponentProps<typeof ListFilters>,
    "categoryOptions" | "poetOptions" | "categoryValue" | "poetValue" | "sortValue"
  >;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <SubmissionStatusFilters
        value={status}
        counts={counts}
        className="flex flex-wrap gap-2"
      />
      <ListFilters
        {...filters}
        sortOptions={[
          "date_desc",
          "date_asc",
          "alphabetical",
          "likes_desc",
          "likes_asc",
        ]}
        className="mb-0"
      />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant={
        status === "approved"
          ? "secondary"
          : status === "rejected" || status === "removed"
            ? "destructive"
            : "outline"
      }
    >
      <T
        ns="MySubmissions"
        k={
          status === "approved"
            ? "approved"
            : status === "rejected"
              ? "rejected"
              : status === "removed"
                ? "removed"
                : "pending"
        }
      />
    </Badge>
  );
}

export type SubmissionItem = {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  poetName: string | null;
  proposedNameAm: string | null;
  /** Why it was rejected, or removed later. */
  reason: string | null;
  /** The published poem it repeated, or whose text it completed. */
  repeatOf: string | null;
};

export function SubmissionCard({
  item,
  actions,
  resend,
}: {
  item: SubmissionItem;
  actions?: React.ReactNode;
  /** For rejected poems. */
  resend?: React.ReactNode;
}) {
  return (
    <Card className="border-primary/15 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium">{item.title}</p>
            <p className="text-sm text-muted-foreground">
              <LocalizedSubmissionPoet
                proposedNameAm={item.proposedNameAm}
                poetName={item.poetName}
              />{" "}
              · <LocalizedDate iso={item.createdAt} variant="numeric" />
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status={item.status} />
            {/* Edit and cancel exist only while the row is still
              pending — an approved/rejected card is read-only. */}
            {item.status === "pending" ? actions : null}
          </div>
        </div>
        {(item.status === "rejected" || item.status === "removed") && item.reason ? (
          <p className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <T ns="MySubmissions" k="reason" />:{" "}
            {item.reason === BANNED_REASON ? (
              <T ns="MySubmissions" k="bannedReason" />
            ) : item.reason === REPEAT_REASON ? (
              <T ns="Repeats" k="reasonRepeat" />
            ) : (
              item.reason
            )}
          </p>
        ) : null}
        {item.repeatOf && item.status !== "pending" ? (
          <p className="mt-3 text-sm">
            {item.status === "approved" ? <><T ns="Repeats" k="usedToComplete" />{" "}</> : null}
            <Link
              href={`/poems/${item.repeatOf}`}
              className="font-medium text-primary underline underline-offset-4"
            >
              <T ns="Repeats" k="openPublished" />
            </Link>
          </p>
        ) : null}
        {resend}
      </CardContent>
    </Card>
  );
}

export function SubmissionGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}
