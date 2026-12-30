import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { firstRelation } from "@/lib/relations";
import { getFavoriteCounts } from "@/lib/favorites";
import { optionList, type ListFilterOption } from "@/lib/filter-options";
import { LocalizedEmptyState } from "@/components/i18n/localized";
import { RememberShape } from "@/components/remembered-shape";
import { cardOutline, outlineOf } from "@/lib/outline";
import { FAVORITE_SORTS } from "@/lib/list-sorts";
import { displayTitle } from "@/lib/seo/text";
import { FavoritesFrame, FavoritesList, type FavoriteItem } from "./view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My favorites",
  robots: { index: false, follow: false },
};

type CategoryRow = {
  id: string;
  name_am: string | null;
  name_en: string | null;
};

type PoemRow = {
  id: string;
  title: string;
  body: string;
  category_id: string | null;
  poem_number: number;
  slug: string;
  attribution_status: string;
  view_count: number | null;
  categories: CategoryRow[] | null;
  tags: string[] | null;
  poets:
    | { id: string; name_am: string; name_en: string }[]
    | { id: string; name_am: string; name_en: string }
    | null;
};

type PoetRow = { id: string; name_am: string; name_en: string };
type RemovedRow = {
  poem_id: string;
  poem_number: number;
  title: string | null;
  poet_name_am: string | null;
  poet_name_en: string | null;
  created_at: string;
};
type FavoriteDisplayRow = {
  savedAt: string;
  poem: Omit<PoemRow, "category"> & {
    category: string | null;
    categoryAm: string | null;
    categoryEn: string | null;
  };
  poet: PoetRow | null;
};

function param(value?: string | string[]): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function shownTitle(item: FavoriteItem) {
  return "removed" in item ? item.removed.title : displayTitle(item.poem.title, item.poem.body);
}

export default async function FavoritesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    poet?: string | string[];
    sort?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const q = param(params.q).trim();
  const needle = q.toLocaleLowerCase();
  const category = param(params.category);
  const poet = param(params.poet);
  const sort =
    FAVORITE_SORTS.find((option) => option === param(params.sort)) ?? FAVORITE_SORTS[0];
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/favorites");

  const [{ data: favorites, error }, { data: notices }] = await Promise.all([
    supabase
    .from("favorites")
    .select(
      "id, poem_id, created_at, poems(id, title, body, category_id, poem_number, slug, attribution_status, view_count, categories(id, name_am, name_en), tags, poets(id, name_am, name_en))",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false }),
    supabase.rpc("my_removed_favorites"),
  ]);

  const rows = (favorites ?? [])
    .map((fav) => {
      const poem = firstRelation<PoemRow>(fav.poems);
      if (!poem) return null;
      const poet = firstRelation<PoetRow>(poem.poets) ?? null;
      const categoryRow = firstRelation<CategoryRow>(poem.categories);
      return {
        savedAt: fav.created_at,
        poem: {
          ...poem,
          category: categoryRow?.name_am || categoryRow?.name_en || null,
          categoryAm: categoryRow?.name_am ?? null,
          categoryEn: categoryRow?.name_en ?? null,
        },
        poet,
      } satisfies FavoriteDisplayRow;
    })
    .filter((row): row is FavoriteDisplayRow => row !== null);

  // Filter options come from THIS user's favorites only — never the site-wide
  // category/poet registries.
  const categoryOptions: ListFilterOption[] = optionList(
    rows.map(({ poem }) =>
      poem.category_id
        ? {
            id: poem.category_id,
            label: poem.category ?? poem.category_id,
            labelAm: poem.categoryAm,
            labelEn: poem.categoryEn,
          }
        : null,
    ),
  );
  const poetOptions: ListFilterOption[] = optionList(
    rows.map(({ poet }) =>
      poet ? { id: poet.id, label: poet.name_am || poet.name_en } : null,
    ),
  );

  // Category and poet filters combine (category AND poet), and both stack on
  // top of the text search. Filter state lives in the URL.
  const filteredRows = rows
    .filter(
      (row) =>
        (!category || row.poem.category_id === category) &&
        (!poet || row.poet?.id === poet),
    )
    .filter(({ poem, poet }) =>
      needle
        ? [poem.title, ...(poem.tags ?? []), poet?.name_am, poet?.name_en]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase()
            .includes(needle)
        : true,
    );
  const favoriteCounts = await getFavoriteCounts(
    rows.map((row) => row.poem.id),
  );

  // Poems that were taken down keep their place, but cannot be searched or filtered.
  const removed: { savedAt: string; item: FavoriteItem }[] =
    needle || category || poet
      ? []
      : ((notices ?? []) as RemovedRow[]).map((notice) => ({
          savedAt: notice.created_at,
          item: {
            removed: {
              id: notice.poem_id,
              number: notice.poem_number,
              title: notice.title,
              poetName: notice.poet_name_am ?? notice.poet_name_en,
            },
          },
        }));
  const withNotices = (list: FavoriteDisplayRow[]): FavoriteItem[] =>
    [...list.map((row) => ({ savedAt: row.savedAt, item: toItem(row) })), ...removed]
      .sort((a, b) => {
        const newestFirst = Date.parse(b.savedAt) - Date.parse(a.savedAt);
        if (sort === "alphabetical") {
          // Notices whose title is hidden come last.
          const [left, right] = [shownTitle(a.item), shownTitle(b.item)];
          if (!left || !right) return Number(!left) - Number(!right) || newestFirst;
          return left.localeCompare(right, "am") || newestFirst;
        }
        return sort === "date_asc" ? -newestFirst : newestFirst;
      })
      .map(({ item }) => item);

  const toItem = ({ poem, poet }: FavoriteDisplayRow) => ({
    poem: {
      id: poem.id,
      title: poem.title,
      body: poem.body,
      category: poem.category,
      categoryAm: poem.categoryAm,
      categoryEn: poem.categoryEn,
      tags: poem.tags,
      poem_number: poem.poem_number,
      slug: poem.slug,
      attribution_status: poem.attribution_status,
    },
    poet: poet && { name_am: poet.name_am, name_en: poet.name_en },
    favoriteCount: favoriteCounts.get(poem.id) ?? 0,
    viewCount: poem.view_count ?? 0,
  });

  return (
    <FavoritesFrame
      q={q}
      filters={
        rows.length + removed.length > 0
          ? { categoryOptions, poetOptions, categoryValue: category, poetValue: poet, sortValue: sort }
          : undefined
      }
    >
      {error ? (
        <LocalizedEmptyState
          ns="Favorites"
          titleKey="errorTitle"
          descKey="errorDesc"
        />
      ) : rows.length + removed.length === 0 ? (
        <LocalizedEmptyState
          ns="Favorites"
          titleKey="emptyTitle"
          descKey="emptyDesc"
        />
      ) : (
        <>
          <RememberShape
            id="favorites"
            shape={withNotices(rows)
              .slice(0, 24)
              .map((item) =>
                "removed" in item
                  ? outlineOf(item)
                  : cardOutline(item, displayTitle(item.poem.title, item.poem.body)),
              )}
          />
          <FavoritesList
            items={withNotices(filteredRows)}
            empty={
              <LocalizedEmptyState
                ns="Favorites"
                titleKey="noMatchTitle"
                descKey="noMatchDesc"
              />
            }
          />
        </>
      )}
    </FavoritesFrame>
  );
}
