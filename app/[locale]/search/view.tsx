import { PageTitle } from "@/components/skeletonize";
import { T } from "@/components/i18n/localized";

/** Heading of /search, shared by the page and its loading state. */
export function SearchFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <PageTitle className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        <T ns="SearchPage" k="title" />
      </PageTitle>
      <p className="mb-6 text-sm leading-7 text-muted-foreground">
        <T ns="SearchPage" k="intro" />
      </p>
      {children}
    </div>
  );
}
