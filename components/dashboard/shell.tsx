import { DashboardMenu } from "@/components/dashboard/menu";
import type { ModerationPendingCounts } from "@/lib/moderation";

/**
 * The frame of /moderate: a menu and the page beside it. `data-dashboard` hides the
 * public header and footer (globals.css), so a 404 or a refusal still shows them.
 */
export function DashboardShell({
  isSuperAdmin = false,
  counts,
  children,
}: {
  isSuperAdmin?: boolean;
  counts: ModerationPendingCounts | null;
  children: React.ReactNode;
}) {
  return (
    <div data-dashboard="" className="lg:flex">
      <DashboardMenu
        isSuperAdmin={isSuperAdmin}
        pendingSubmissions={counts?.pendingSubmissions ?? 0}
        openReports={counts?.openReports ?? 0}
      />
      <div className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 sm:px-8 lg:py-10">{children}</div>
    </div>
  );
}
