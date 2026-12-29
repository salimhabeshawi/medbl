import { Breadcrumbs } from "@/components/breadcrumbs";
import { T } from "@/components/i18n/localized";
import { PoetsToolbar } from "@/components/list-toolbar";
import { PageTitle } from "@/components/skeletonize";

export const PAGE_SIZE = 12;

/** Everything on /poets except the poets, shared by the page and its loading state. */
export function PoetsFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[{ name: "ገጣሚዎች", href: "/poets", label: <T ns="Poets" k="heading" /> }]}
      />
      <div className="mb-8">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          <T ns="Poets" k="registry" />
        </p>
        <PageTitle className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="Poets" k="heading" />
        </PageTitle>
        <p className="text-sm leading-7 text-muted-foreground">
          <T ns="Poets" k="subheading" />
        </p>
      </div>
      <PoetsToolbar />
      {children}
    </div>
  );
}
