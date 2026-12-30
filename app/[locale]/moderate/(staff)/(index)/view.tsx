import Link from "next/link";
import { ArrowRight, CircleCheck, Copy, FileCheck2, Flag, Inbox } from "lucide-react";
import { DashboardHeader, Panel } from "@/components/dashboard/parts";
import { T } from "@/components/i18n/localized";
import { LinkPending } from "@/components/link-pending";

export type RepeatCounts = { waiting: number; published: number };

/** The staff overview, shared by the page and its loading state. */
export function OverviewView({
  pendingSubmissions,
  openReports,
  repeats,
  glance,
}: {
  pendingSubmissions: number | null;
  openReports: number | null;
  repeats: RepeatCounts;
  /** The super admin's figures. */
  glance: React.ReactNode;
}) {
  const next = pendingSubmissions
    ? { href: "/moderate/submissions", key: "waitingSubmissions", count: pendingSubmissions }
    : openReports
      ? { href: "/moderate/reports", key: "waitingReports", count: openReports }
      : null;
  const queues = [
    {
      href: "/moderate/submissions",
      icon: FileCheck2,
      value: pendingSubmissions,
      label: <T ns="Moderate" k="pendingSubmissionsCard" />,
      hint:
        repeats.waiting > 0 ? (
          <span className="text-destructive">
            <T ns="Repeats" k="waitingCount" values={{ count: repeats.waiting }} />
          </span>
        ) : (
          <T ns="Moderate" k="pendingSubmissionsHint" />
        ),
    },
    {
      href: "/moderate/reports",
      icon: Flag,
      value: openReports,
      label: <T ns="Moderate" k="openReportsCard" />,
      hint: <T ns="Moderate" k="openReportsHint" />,
    },
    {
      href: "/moderate/repeats",
      icon: Copy,
      value: repeats.published,
      label: <T ns="Moderate" k="repeatsTab" />,
      hint: <T ns="Repeats" k="publishedCount" values={{ count: repeats.published }} />,
    },
  ];

  return (
    <div>
      <DashboardHeader
        title={<T ns="Moderate" k="overview" />}
        intro={<T ns="Moderate" k="dashboardSubtitle" />}
      />
      <div className="space-y-6">
        {next ? (
          <Link
            href={next.href}
            className="relative flex items-center gap-4 rounded-xl bg-primary px-5 py-4 text-primary-foreground outline-none transition-colors hover:bg-[color-mix(in_oklch,var(--primary),var(--foreground)_15%)] focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <LinkPending />
            <Inbox className="size-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 grow font-semibold">
              <T ns="Moderate" k={next.key} values={{ count: next.count }} />
            </span>
            <span className="flex shrink-0 items-center gap-2 text-sm font-semibold">
              <span className="max-sm:sr-only"><T ns="Moderate" k="groupReview" /></span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </Link>
        ) : pendingSubmissions === null || openReports === null || repeats.published > 0 ? null : (
          <Panel className="flex items-center gap-3 px-5 py-4">
            <CircleCheck className="size-5 shrink-0 text-secondary" aria-hidden="true" />
            <p className="font-medium"><T ns="Moderate" k="nothingWaiting" /></p>
          </Panel>
        )}

        <ul className="grid gap-4 md:grid-cols-3">
          {queues.map(({ href, icon: Icon, value, label, hint }) => (
            <li key={href}>
              <Link
                href={href}
                className="relative flex h-full flex-col rounded-xl border border-border bg-card p-5 outline-none transition-colors hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <LinkPending />
                <span className="flex items-center justify-between gap-3">
                  <span className="text-2xl font-semibold tabular-nums">{value ?? "–"}</span>
                  <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                </span>
                <span className="mt-2 text-sm font-semibold">{label}</span>
                <span className="mt-0.5 text-sm leading-6 text-muted-foreground">{hint}</span>
              </Link>
            </li>
          ))}
        </ul>
        {glance}
      </div>
    </div>
  );
}
