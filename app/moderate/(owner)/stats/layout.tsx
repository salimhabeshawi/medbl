import { BackLink } from "@/components/back-link";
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
      <BackLink fallbackHref="/moderate"><T ns="Moderate" k="backModeration" /></BackLink>
      <h2 className="mb-4 font-serif text-2xl font-semibold"><T ns="Stats" k="title" /></h2>
      <StatsShell context={context}>{children}</StatsShell>
    </div>
  );
}
