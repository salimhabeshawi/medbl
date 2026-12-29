import { Breadcrumbs } from "@/components/breadcrumbs";
import { T } from "@/components/i18n/localized";
import { PoemsToolbar } from "@/components/list-toolbar";
import { PostPoemAction } from "@/components/post-poem-action";
import { PageTitle } from "@/components/skeletonize";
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
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Breadcrumbs
        items={[{ name: "ግጥሞች", href: "/poems", label: <T ns="Poems" k="heading" /> }]}
      />
      <div className="mb-5 flex items-center justify-between gap-3">
        <PageTitle className="min-w-0 text-3xl font-bold"><T ns="Poems" k="heading" /></PageTitle>
        <PostPoemAction />
      </div>
      <PoemsToolbar
        categories={categories.map(({ id, name_am, name_en }) => ({ id, name_am, name_en }))}
      />
      {children}
    </div>
  );
}
