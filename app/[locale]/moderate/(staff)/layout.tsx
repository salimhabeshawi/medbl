import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getCurrentUserWithRole,
  getModerationPendingCounts,
  hasPendingModeration,
  isModerator,
  isSuperAdmin,
} from "@/lib/moderation";
import { ModerationDotSync } from "@/components/session-provider";
import { StaffProvider } from "@/components/staff-context";
import { DashboardShell } from "@/components/dashboard/shell";
import { LocalizedEmptyState } from "@/components/i18n/localized";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Moderation",
  robots: { index: false, follow: false },
};

export default async function ModerateLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUserWithRole();

  if (!user) {
    redirect("/login?error=signInFirst&next=%2Fmoderate");
  }

  if (!isModerator(user.role)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <LocalizedEmptyState
          ns="Moderate"
          titleKey="notAuthorizedTitle"
          descKey="notAuthorizedDesc"
        />
      </div>
    );
  }

  const counts = await getModerationPendingCounts();
  return (
    <DashboardShell isSuperAdmin={isSuperAdmin(user.role)} counts={counts}>
      <ModerationDotSync dot={hasPendingModeration(counts)} />
      <StaffProvider
        value={{
          isSuperAdmin: isSuperAdmin(user.role),
          pendingSubmissions: counts?.pendingSubmissions ?? null,
          openReports: counts?.openReports ?? null,
        }}
      >
        {children}
      </StaffProvider>
    </DashboardShell>
  );
}
