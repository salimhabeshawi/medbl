"use client";

import { useSearchParams } from "next/navigation";
import { LocalizedEmptyState } from "@/components/i18n/localized";
import { recallShape } from "@/components/remembered-shape";
import { useSession } from "@/components/session-provider";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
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
      <FavoritesList
        items={items}
        filters={{ categoryOptions: ANY, poetOptions: ANY, categoryValue: "", poetValue: "" }}
      />
    </Blank>
  );
}

export default function FavoritesLoading() {
  const q = (useSearchParams().get("q") ?? "").trim();
  return (
    <LoadingView>
      <FavoritesFrame q={q}>
        <Items />
      </FavoritesFrame>
    </LoadingView>
  );
}
