import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/shell";
import { requireSuperAdmin } from "@/lib/auth/roles";
import { getModerationPendingCounts } from "@/lib/moderation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Moderation",
  robots: { index: false, follow: false },
};

// Checked here so the 404 status is sent before anything streams. Pages check
// again, because layouts do not re-run on client-side navigation.
export default async function OwnerLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireSuperAdmin();
  return (
    <DashboardShell isSuperAdmin counts={await getModerationPendingCounts()}>
      {children}
    </DashboardShell>
  );
}
