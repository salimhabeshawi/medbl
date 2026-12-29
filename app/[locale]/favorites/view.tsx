"use client";

import { BackLink } from "@/components/back-link";
import { CardGrid } from "@/components/card-grid";
import { FavoriteRow } from "@/components/favorite-row";
import { T } from "@/components/i18n/localized";
import { ListFilters } from "@/components/list-filters";
import { ListSearch } from "@/components/list-search";
import { RemovedFavoriteCard, type RemovedFavorite } from "@/components/removed-favorite-card";
import { PageTitle } from "@/components/skeletonize";

/** Heading and search of /favorites, shared by the page and its loading state. */
export function FavoritesFrame({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <BackLink fallbackHref="/home"><T ns="Favorites" k="back" /></BackLink>
      <div className="mb-8">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          <T ns="Favorites" k="eyebrow" />
        </p>
        <PageTitle className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="Favorites" k="title" />
        </PageTitle>
        <p className="text-sm leading-7 text-muted-foreground">
          <T ns="Favorites" k="subtitle" />
        </p>
      </div>
      <div className="mb-8">
        <ListSearch
          value={q}
          placeholderKey={{ ns: "Favorites", k: "searchPlaceholder" }}
        />
      </div>

      {children}
    </div>
  );
}

export type FavoriteItem =
  | Omit<React.ComponentProps<typeof FavoriteRow>, "key">
  | { removed: RemovedFavorite };

/** The filters and the reader's poems. */
export function FavoritesList({
  items,
  filters,
  empty,
}: {
  items: FavoriteItem[];
  filters: React.ComponentProps<typeof ListFilters>;
  /** Shown when the filters leave nothing. */
  empty?: React.ReactNode;
}) {
  return (
    <>
      <ListFilters {...filters} />
      {items.length > 0 ? (
        <CardGrid>
          {items.map((item) =>
            "removed" in item ? (
              <RemovedFavoriteCard key={item.removed.id} poem={item.removed} />
            ) : (
              <FavoriteRow key={item.poem.id} {...item} />
            ),
          )}
        </CardGrid>
      ) : (
        empty
      )}
    </>
  );
}
