import { redirect } from "next/navigation";
import { ListPagination } from "@/components/list-pagination";
import { QUEUE_PAGE_SIZE, pageHref } from "@/lib/paging";
import { parsePage } from "@/lib/seo/urls";
import { createClient } from "@/lib/supabase/server";
import { firstRelation } from "@/lib/relations";
import { RememberShape } from "@/components/remembered-shape";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LocalizedEmptyState, T } from "@/components/i18n/localized";
import { getSubmitters } from "@/lib/submitters";
import { outlineOf } from "@/lib/outline";
import { ReportList, ReportsFrame, type ReportItem } from "./view";

export const metadata = { title: "Moderation — reports" };

type ReportedPoem = {
  id: string;
  title: string;
  attribution_status: string;
  submitted_by: string | null;
};

export default async function ModerateReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const page = parsePage((await searchParams).page);
  const from = (page - 1) * QUEUE_PAGE_SIZE;
  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("reports")
    .select(
      "id, reason, status, created_at, former_attribution_status, poem_id, poems(id, title, attribution_status, submitted_by)",
      { count: "exact" },
    )
    .eq("status", "open")
    .order("created_at", { ascending: true })
    .order("id")
    .range(from, from + QUEUE_PAGE_SIZE - 1);
  // The last card of a page may just have been handled.
  if (page > 1 && !data?.length) redirect("/moderate/reports");

  const poemOf = (report: { poems: unknown }) => firstRelation<ReportedPoem>(report.poems as ReportedPoem);
  const submitters = await getSubmitters(
    supabase,
    (data ?? []).map((report) => poemOf(report)?.submitted_by),
  );

  const reports = (data ?? []).map((report): ReportItem => {
    const poem = poemOf(report);
    return {
      id: report.id,
      poemTitle: poem?.title ?? null,
      poemId: report.poem_id,
      poemStatus: poem?.attribution_status ?? "community",
      formerStatus: report.former_attribution_status,
      reason: report.reason,
      createdAt: report.created_at,
      submitter: submitters.get(poem?.submitted_by ?? "") ?? null,
    };
  });

  return (
    <ReportsFrame>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle><T ns="Moderate" k="loadReportsError" /></AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : (
        <>
          <RememberShape id="open-reports" shape={outlineOf(reports.slice(0, 12))} />
          {reports.length > 0 ? (
            <>
              <ReportList items={reports} />
              <ListPagination
                page={page}
                totalPages={Math.ceil((count ?? 0) / QUEUE_PAGE_SIZE)}
                href={pageHref("/moderate/reports")}
              />
            </>
          ) : (
            <LocalizedEmptyState
              ns="Moderate"
              titleKey="noOpenReports"
              descKey="noOpenReportsDesc"
            />
          )}
        </>
      )}
    </ReportsFrame>
  );
}
