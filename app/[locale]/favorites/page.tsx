import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { firstRelation } from "@/lib/relations";
import { FavoriteRow } from "@/components/favorite-row";
import { ListSearch } from "@/components/list-search";
import { getFavoriteCounts } from "@/lib/favorites";
import { optionList, type ListFilterOption } from "@/lib/filter-options";
import { ListFilters } from "@/components/list-filters";
import { BackLink } from "@/components/back-link";
import { LocalizedEmptyState, T } from "@/components/i18n/localized";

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
type FavoriteDisplayRow = {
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

export default async function FavoritesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    poet?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const q = param(params.q).trim();
  const needle = q.toLocaleLowerCase();
  const category = param(params.category);
  const poet = param(params.poet);
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/favorites");

  const { data: favorites, error } = await supabase
    .from("favorites")
    .select(
      "id, poem_id, created_at, poems(id, title, body, category_id, poem_number, slug, attribution_status, view_count, categories(id, name_am, name_en), tags, poets(id, name_am, name_en))",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const rows = (favorites ?? [])
    .map((fav) => {
      const poem = firstRelation<PoemRow>(fav.poems);
      if (!poem) return null;
      const poet = firstRelation<PoetRow>(poem.poets) ?? null;
      const categoryRow = firstRelation<CategoryRow>(poem.categories);
      return {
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <BackLink fallbackHref="/home"><T ns="Favorites" k="back" /></BackLink>
      <div className="mb-8">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          <T ns="Favorites" k="eyebrow" />
        </p>
        <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="Favorites" k="title" />
        </h1>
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

      {error ? (
        <LocalizedEmptyState
          ns="Favorites"
          titleKey="errorTitle"
          descKey="errorDesc"
        />
      ) : rows.length === 0 ? (
        <LocalizedEmptyState
          ns="Favorites"
          titleKey="emptyTitle"
          descKey="emptyDesc"
        />
      ) : (
        <>
          <ListFilters
            categoryOptions={categoryOptions}
            poetOptions={poetOptions}
            categoryValue={category}
            poetValue={poet}
          />
          {filteredRows.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRows.map((row) => (
                <FavoriteRow
                  key={row.poem.id}
                  poem={row.poem}
                  poet={row.poet}
                  favoriteCount={favoriteCounts.get(row.poem.id) ?? 0}
                  viewCount={row.poem.view_count ?? 0}
                />
              ))}
            </div>
          ) : (
            <LocalizedEmptyState
              ns="Favorites"
              titleKey="noMatchTitle"
              descKey="noMatchDesc"
            />
          )}
        </>
      )}
    </div>
  );
}
