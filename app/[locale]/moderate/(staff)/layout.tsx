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
import { ModerateShell } from "@/components/moderate-shell";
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
    redirect("/login?error=Please log in to access moderation.");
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
    <ModerateShell isSuperAdmin={isSuperAdmin(user.role)}>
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
    </ModerateShell>
  );
}
