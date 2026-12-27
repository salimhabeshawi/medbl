import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ArrowRight, FileCheck2, Flag } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryManager } from "@/components/category-manager";
import { BackLink } from "@/components/back-link";
import type { CategoryRecord } from "@/components/category-manager";
import { SuperAdminGlance } from "@/components/super-admin-glance";
import { getCurrentRole } from "@/lib/auth/roles";
import { T } from "@/components/i18n/localized";

export const metadata = { title: "Moderation" };

async function count(
  query: PromiseLike<{ count: number | null; error: unknown }>,
) {
  const result = await query;
  return result.error ? null : (result.count ?? 0);
}

export default async function ModerateOverviewPage() {
  const supabase = await createClient();

  const [role, pendingSubmissions, openReports] = await Promise.all([
    getCurrentRole(),
    count(
      supabase
        .from("poem_submissions")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
    ),
    count(
      supabase
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("status", "open"),
    ),
  ]);
  const { data: categoryRows } = await supabase
    .from("categories")
    .select("id, name_am, name_en, slug, description_am")
    .order("name_en");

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
      {role === "super_admin" ? (
        <SuperAdminGlance
          pendingSubmissions={pendingSubmissions}
          openReports={openReports}
        />
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <Link key={card.href} href={card.href}>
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
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary">
                  <T ns="Moderate" k="openQueue" /> <ArrowRight className="size-4" />
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <CategoryManager categories={(categoryRows ?? []) as CategoryRecord[]} />
    </div>
  );
}
