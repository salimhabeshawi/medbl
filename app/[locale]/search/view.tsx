import { PageHeader, PageShell } from "@/components/page-shell";
import { T } from "@/components/i18n/localized";

/** Heading of /search, shared by the page and its loading state. */
export function SearchFrame({ children }: { children: React.ReactNode }) {
  return (
    <PageShell width="text">
      <PageHeader title={<T ns="SearchPage" k="title" />} intro={<T ns="SearchPage" k="intro" />} />
      {children}
    </PageShell>
  );
}
