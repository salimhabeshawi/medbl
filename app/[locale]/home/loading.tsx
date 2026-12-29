import { Blank, LoadingBlock, LoadingView, StoredPageLoading } from "@/components/skeletonize";
import { cardOutline, outlineOf } from "@/lib/outline";
import { HomeView, loadHome } from "./view";

export default async function HomeLoading() {
  const home = await loadHome().catch(() => null);
  return (
    <StoredPageLoading>
      <LoadingView>
        {home ? (
          <Blank>
            <HomeView
              {...outlineOf({ ...home, categories: [], letters: home.letters })}
              recentPoems={home.recentPoems.map((card) => cardOutline(card))}
              featuredPoems={home.featuredPoems.map((card) => cardOutline(card))}
              categories={home.categories}
            />
          </Blank>
        ) : (
          <LoadingBlock />
        )}
      </LoadingView>
    </StoredPageLoading>
  );
}
