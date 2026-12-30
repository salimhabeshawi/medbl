import { DashboardHeader } from "@/components/dashboard/parts";
import { T } from "@/components/i18n/localized";

/** Heading of the moderators page, shared by the page and its loading state. */
export function AdminsFrame({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <DashboardHeader
        title={<T ns="Moderate" k="adminsTab" />}
        intro={<T ns="Moderate" k="adminsIntro" />}
      />
      {children}
    </div>
  );
}
