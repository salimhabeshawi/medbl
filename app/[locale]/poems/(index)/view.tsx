import { Breadcrumbs } from "@/components/breadcrumbs";
import { T } from "@/components/i18n/localized";
import { PoemsToolbar } from "@/components/list-toolbar";
import { PostPoemAction } from "@/components/post-poem-action";
import { PageHeader, PageShell } from "@/components/page-shell";
import type { CategorySearchItem } from "@/components/universal-search";

// 12 poems per page: 3-column grid × 4 rows on desktop.
export const PAGE_SIZE = 12;

/** Everything on /poems except the poems, shared by the page and its loading state. */
export function PoemsFrame({
  categories,
  children,
}: {
  categories: CategorySearchItem[];
  children: React.ReactNode;
}) {
  return (
    <PageShell>
      <Breadcrumbs
        items={[{ name: "ግጥሞች", href: "/poems", label: <T ns="Poems" k="heading" /> }]}
      />
      <PageHeader title={<T ns="Poems" k="heading" />} className="mb-5 sm:mb-6">
        <PostPoemAction />
      </PageHeader>
      <PoemsToolbar
        categories={categories.map(({ id, name_am, name_en }) => ({ id, name_am, name_en }))}
      />
      {children}
    </PageShell>
  );
}
