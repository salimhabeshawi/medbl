import { LocalizedEmptyState } from "@/components/i18n/localized";
import { ListSkeleton } from "@/components/list-skeleton";
import { PoemCard } from "@/components/poem-card";
import { LoadingBlock, LoadingView } from "@/components/skeletonize";
import { cardOutline } from "@/lib/outline";
import { listCategories, listPoems, toPoemCard } from "@/lib/public/data";
import { displayTitle } from "@/lib/seo/text";
import { PAGE_SIZE, PoemsFrame } from "./view";

export default async function PoemsLoading() {
  // The same stored answers the page uses. If they fail, the page reports it.
  const [{ poems, total }, categories] = await Promise.all([
    listPoems({ sort: "date_desc", limit: PAGE_SIZE }),
    listCategories(),
  ]).catch(() => [{ poems: [], total: 0 }, []] as const);
  return (
    <LoadingView>
      <PoemsFrame categories={[...categories]}>
        {poems.length > 0 ? (
          <ListSkeleton
            total={total}
            perPage={PAGE_SIZE}
            uncounted={["q", "tag"]}
            categoryTotals={Object.fromEntries(categories.map(({ id, poem_count }) => [id, poem_count]))}
            empty={<LocalizedEmptyState ns="Poems" titleKey="noPoemsTitle" descKey="noPoemsDesc" />}
            items={poems.map((poem) => (
              <PoemCard
                key={poem.id}
                {...cardOutline(toPoemCard(poem), displayTitle(poem.title, poem.body))}
                showFavoriteCount={false}
              />
            ))}
          />
        ) : (
          <LoadingBlock />
        )}
      </PoemsFrame>
    </LoadingView>
  );
}
