import { ShieldCheck } from "lucide-react";
import { ModerateNav } from "@/components/moderate-nav";
import { T } from "@/components/i18n/localized";

/** Header and section nav shared by the staff and super-admin route groups. */
export function ModerateShell({
  isSuperAdmin = false,
  children,
}: {
  isSuperAdmin?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex items-start gap-4"><div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-secondary"><ShieldCheck className="size-6" /></div><div><p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-secondary"><T ns="Moderate" k="staffWorkspace" /></p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl"><T ns="Moderate" k="dashboardTitle" /></h1><p className="mt-2 text-sm text-muted-foreground"><T ns="Moderate" k="dashboardSubtitle" /></p></div></div>
      <ModerateNav isSuperAdmin={isSuperAdmin} />
      {children}
    </div>
  );
}
