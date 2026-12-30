"use client";

import { useSearchParams } from "next/navigation";
import { LocalizedEmptyState } from "@/components/i18n/localized";
import { recallShape } from "@/components/remembered-shape";
import { useSession } from "@/components/session-provider";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
import { FAVORITE_SORTS } from "@/lib/list-sorts";
import { samplePoem, samplePoet } from "@/lib/sample-shapes";
import { FavoritesFrame, FavoritesList, type FavoriteItem } from "./view";

const ANY = [{ id: "any", label: "" }];

function Items() {
  const params = useSearchParams();
  const { user, countFavorites } = useSession();
  // A narrowed list has a length only the server knows.
  if (!user || ["q", "category", "poet"].some((key) => params.get(key))) return <LoadingBlock />;
  const count = countFavorites();
  if (count === 0) {
    return <LocalizedEmptyState ns="Favorites" titleKey="emptyTitle" descKey="emptyDesc" />;
  }
  const seen = recallShape<FavoriteItem[]>("favorites") ?? [];
  const items = Array.from(
    { length: Math.min(count, 24) },
    (_, index) => seen[index] ?? { poem: samplePoem(index), poet: samplePoet },
  );
  return (
    <Blank>
      <FavoritesList items={items} />
    </Blank>
  );
}

export default function FavoritesLoading() {
  const params = useSearchParams();
  const { user, countFavorites } = useSession();
  return (
    <LoadingView>
      <FavoritesFrame
        q={(params.get("q") ?? "").trim()}
        filters={
          user && countFavorites() !== 0
            ? {
                categoryOptions: ANY,
                poetOptions: ANY,
                categoryValue: params.get("category") ?? "",
                poetValue: params.get("poet") ?? "",
                sortValue:
                  FAVORITE_SORTS.find((option) => option === params.get("sort")) ?? FAVORITE_SORTS[0],
              }
            : undefined
        }
      >
        <Items />
      </FavoritesFrame>
    </LoadingView>
  );
}
