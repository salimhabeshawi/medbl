import Link from "next/link";
import { ArrowRight, FileCheck2, Flag } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { CategoryManager, type CategoryRecord } from "@/components/category-manager";
import { T } from "@/components/i18n/localized";
import { LinkPending } from "@/components/link-pending";
import { Card, CardContent } from "@/components/ui/card";

export type RepeatCounts = { waiting: number; published: number };

/** The staff overview, shared by the page and its loading state. */
export function OverviewView({
  pendingSubmissions,
  openReports,
  categories,
  repeats,
  glance,
}: {
  pendingSubmissions: number | null;
  openReports: number | null;
  categories: CategoryRecord[];
  repeats: RepeatCounts;
  /** The super admin's figures. */
  glance: React.ReactNode;
}) {
  const cards = [
    {
      href: "/moderate/submissions",
      labelKey: "pendingSubmissionsCard",
      value: pendingSubmissions,
      hintKey: "pendingSubmissionsHint",
    },
    {
      href: "/moderate/reports",
      labelKey: "openReportsCard",
      value: openReports,
      hintKey: "openReportsHint",
    },
  ];

  return (
    <div>
      <BackLink fallbackHref="/home"><T ns="Moderate" k="backHome" /></BackLink>
      <h2 className="mb-6 font-serif text-2xl font-semibold">
        <T ns="Moderate" k="overview" />
      </h2>
      {glance}
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="relative">
            <LinkPending />
            <Card className="content-card h-full border-primary/15">
              <CardContent className="p-6">
                <div className="mb-5 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {card.href.includes("reports") ? (
                    <Flag className="size-5" />
                  ) : (
                    <FileCheck2 className="size-5" />
                  )}
                </div>
                <p className="text-4xl font-semibold tracking-tight">
                  {card.value === null ? "–" : card.value}
                </p>
                <p className="mt-2 font-medium"><T ns="Moderate" k={card.labelKey} /></p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  <T ns="Moderate" k={card.hintKey} />
                </p>
                {repeats.waiting > 0 && card.href === "/moderate/submissions" ? (
                  <p className="mt-2 text-sm font-medium text-destructive">
                    <T ns="Repeats" k="waitingCount" values={{ count: repeats.waiting }} />
                  </p>
                ) : null}
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary">
                  <T ns="Moderate" k="openQueue" /> <ArrowRight className="size-4" />
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      {repeats.published > 0 ? (
        <p className="mt-4 text-sm">
          <Link href="/moderate/repeats" className="font-medium text-primary underline underline-offset-4">
            <T ns="Repeats" k="publishedCount" values={{ count: repeats.published }} />
          </Link>
        </p>
      ) : null}
      <CategoryManager categories={categories} />
    </div>
  );
}
