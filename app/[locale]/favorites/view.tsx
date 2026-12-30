"use client";

import { BackLink } from "@/components/back-link";
import { CardGrid } from "@/components/card-grid";
import { FavoriteRow } from "@/components/favorite-row";
import { T } from "@/components/i18n/localized";
import { ListFilters } from "@/components/list-filters";
import { ListSearch } from "@/components/list-search";
import { RemovedFavoriteCard, type RemovedFavorite } from "@/components/removed-favorite-card";
import { PageHeader, PageShell } from "@/components/page-shell";
import { FAVORITE_SORTS } from "@/lib/list-sorts";

/** Heading and search of /favorites, shared by the page and its loading state. */
export function FavoritesFrame({
  q,
  filters,
  children,
}: {
  q: string;
  /** Left out while there is nothing to filter. */
  filters?: React.ComponentProps<typeof ListFilters>;
  children: React.ReactNode;
}) {
  return (
    <PageShell>
      <BackLink fallbackHref="/home"><T ns="Favorites" k="back" /></BackLink>
      <PageHeader
        title={<T ns="Favorites" k="title" />}
        intro={<T ns="Favorites" k="subtitle" />}
      />
      <div className="mb-6 flex items-center gap-2">
        <ListSearch
          value={q}
          placeholderKey={{ ns: "Favorites", k: "searchPlaceholder" }}
          collapsible
        />
        {filters ? <ListFilters {...filters} sortOptions={FAVORITE_SORTS} toolbar className="shrink-0" /> : null}
      </div>

      {children}
    </PageShell>
  );
}

export type FavoriteItem =
  | Omit<React.ComponentProps<typeof FavoriteRow>, "key">
  | { removed: RemovedFavorite };

/** The reader's poems. */
export function FavoritesList({
  items,
  empty,
}: {
  items: FavoriteItem[];
  /** Shown when the filters leave nothing. */
  empty?: React.ReactNode;
}) {
  return items.length > 0 ? (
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
  );
}
