import { BackLink } from "@/components/back-link";
import { T } from "@/components/i18n/localized";

/** Heading of the moderators page, shared by the page and its loading state. */
export function AdminsFrame({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <BackLink fallbackHref="/moderate"><T ns="Moderate" k="backModeration" /></BackLink>
      <h2 className="font-serif text-2xl font-semibold"><T ns="Moderate" k="adminsTab" /></h2>
      <p className="mt-2 mb-6 max-w-2xl text-sm leading-6 text-muted-foreground">
        <T ns="Moderate" k="adminsIntro" />
      </p>
      {children}
    </div>
  );
}
