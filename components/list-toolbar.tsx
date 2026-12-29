"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LocalizedCategory, T } from "@/components/i18n/localized";
import { ListSortSelect } from "@/components/list-sort-select";
import { UniversalSearch, type CategorySearchItem } from "@/components/universal-search";
import { POEM_SORTS, POET_SORTS } from "@/lib/list-sorts";
import { isUuid } from "@/lib/seo/urls";

const CHIP = "rounded bg-muted px-2 py-0.5 text-foreground";

/**
 * Search, category, and order of /poems in one row. It reads the address itself, so
 * the page and its loading state show the same thing.
 */
export function PoemsToolbar({ categories }: { categories: CategorySearchItem[] }) {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const tag = params.get("tag") ?? "";
  const rawCategory = params.get("category") ?? "";
  const category = isUuid(rawCategory) ? rawCategory : "";
  const selected = categories.find(({ id }) => id === category);
  const sort = POEM_SORTS.find((option) => option === params.get("sort")) ?? POEM_SORTS[0];

  return (
    <div className="mb-6">
      <UniversalSearch
        key={`${category}|${q}`}
        defaultValue={q}
        categories={categories}
        selectedCategory={category}
        syncCategoryToUrl
        sort={
          <ListSortSelect value={sort} options={[...POEM_SORTS]} heightClassName="h-11" compact />
        }
      />
      {q || category || tag ? (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <span><T ns="Poems" k="filterCategory" />:</span>
          {q ? <span className={CHIP}>“{q}”</span> : null}
          {category ? (
            <span className={CHIP}>
              <LocalizedCategory
                nameAm={selected?.name_am}
                nameEn={selected?.name_en}
                fallback={category}
              />
            </span>
          ) : null}
          {tag ? <span className={CHIP}>#{tag}</span> : null}
          <Link href="/poems" className="ml-1 underline">
            <T ns="Common" k="cancel" />
          </Link>
        </p>
      ) : null}
    </div>
  );
}

/** Search and order of /poets, in the same row. */
export function PoetsToolbar() {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const sort = POET_SORTS.find((option) => option === params.get("sort")) ?? POET_SORTS[0];

  return (
    <div className="mb-8">
      <UniversalSearch
        key={q}
        mode="poets"
        defaultValue={q}
        placeholderKey={{ ns: "Poets", k: "searchPlaceholder" }}
        sort={
          <ListSortSelect value={sort} options={[...POET_SORTS]} heightClassName="h-11" compact />
        }
      />
    </div>
  );
}
