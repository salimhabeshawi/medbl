import { createClient } from "@/lib/supabase/server";
import { firstRelation } from "@/lib/relations";
import { RememberShape } from "@/components/remembered-shape";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LocalizedEmptyState, T } from "@/components/i18n/localized";
import { outlineOf } from "@/lib/outline";
import { ReportList, ReportsFrame, type ReportItem } from "./view";

export const metadata = { title: "Moderation — reports" };

export default async function ModerateReportsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reports")
    .select(
      "id, reason, status, created_at, former_attribution_status, poem_id, poems(id, title, attribution_status)",
    )
    .eq("status", "open")
    .order("created_at", { ascending: true });

  const reports = (data ?? []).map((report): ReportItem => {
    const poem = firstRelation<{ id: string; title: string; attribution_status: string }>(
      report.poems,
    );
    return {
      id: report.id,
      poemTitle: poem?.title ?? null,
      poemId: report.poem_id,
      poemStatus: poem?.attribution_status ?? "community",
      formerStatus: report.former_attribution_status,
      reason: report.reason,
      createdAt: report.created_at,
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
            <ReportList items={reports} />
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
