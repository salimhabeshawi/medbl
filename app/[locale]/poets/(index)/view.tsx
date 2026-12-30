import { Breadcrumbs } from "@/components/breadcrumbs";
import { T } from "@/components/i18n/localized";
import { PoetsToolbar } from "@/components/list-toolbar";
import { PageHeader, PageShell } from "@/components/page-shell";

export const PAGE_SIZE = 12;

/** Everything on /poets except the poets, shared by the page and its loading state. */
export function PoetsFrame({ children }: { children: React.ReactNode }) {
  return (
    <PageShell>
      <Breadcrumbs
        items={[{ name: "ገጣሚዎች", href: "/poets", label: <T ns="Poets" k="heading" /> }]}
      />
      <PageHeader
        title={<T ns="Poets" k="heading" />}
        intro={<T ns="Poets" k="subheading" />}
      />
      <PoetsToolbar />
      {children}
    </PageShell>
  );
}
