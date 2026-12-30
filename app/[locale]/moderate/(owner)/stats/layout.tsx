import { DashboardHeader } from "@/components/dashboard/parts";
import { T } from "@/components/i18n/localized";
import { StatsShell } from "@/components/stats/stats-shell";
import { requireSuperAdmin } from "@/lib/auth/roles";
import { getRangeContext } from "@/lib/stats/queries";

export const metadata = { title: "Moderation — stats" };

export default async function StatsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireSuperAdmin();
  const context = await getRangeContext();
  return (
    <div>
      <DashboardHeader
        title={<T ns="Stats" k="title" />}
        intro={<T ns="Moderate" k="statsHint" />}
      />
      <StatsShell context={context}>{children}</StatsShell>
    </div>
  );
}
