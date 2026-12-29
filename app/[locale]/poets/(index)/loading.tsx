import { ListSkeleton } from "@/components/list-skeleton";
import { listedPoetCards } from "@/components/listed-poet-cards";
import { LoadingBlock, LoadingView } from "@/components/skeletonize";
import { listPoets } from "@/lib/public/data";
import { PAGE_SIZE, PoetsFrame } from "./view";

export default async function PoetsLoading() {
  // The same stored answers the page uses. If they fail, the page reports it.
  const { poets, total } = await listPoets({ sort: "poems_desc", limit: PAGE_SIZE }).catch(() => ({
    poets: [],
    total: 0,
  }));
  return (
    <LoadingView>
      <PoetsFrame>
        {poets.length > 0 ? (
          <ListSkeleton
            total={total}
            perPage={PAGE_SIZE}
            uncounted={["q"]}
            items={await listedPoetCards(poets, { outlined: true })}
          />
        ) : (
          <LoadingBlock />
        )}
      </PoetsFrame>
    </LoadingView>
  );
}
