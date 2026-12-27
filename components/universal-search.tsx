"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePublicPathname } from "@/components/use-public-pathname";
import { Filter, Search } from "lucide-react";
import { SearchSnippet } from "@/components/search-snippet";
import { useSuggestions } from "@/components/use-suggestions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLocale, useTranslations } from "next-intl";
import { suggestUrl } from "@/lib/suggestions";

export type CategorySearchItem = {
  id: string;
  name_am: string | null;
  name_en: string | null;
};

export function UniversalSearch({
  mode = "poems",
  defaultValue = "",
  placeholder,
  placeholderKey,
  categories = [],
  selectedCategory = "",
  syncCategoryToUrl = false,
}: {
  mode?: "poems" | "poets";
  defaultValue?: string;
  placeholder?: string;
  placeholderKey?: { ns: string; k: string };
  categories?: CategorySearchItem[];
  selectedCategory?: string;
  syncCategoryToUrl?: boolean;
}) {
  const locale = useLocale();
  const tSearch = useTranslations("Search");
  const tPoems = useTranslations("Poems");
  const tPoets = useTranslations("Poets");
  const tResults = useTranslations("SearchPage");
  const tPlaceholder = useTranslations(placeholderKey?.ns ?? "Search");
  const router = useRouter();
  const pathname = usePublicPathname();

  const searchPlaceholder =
    placeholder ||
    (placeholderKey ? tPlaceholder(placeholderKey.k) : tSearch("placeholder"));

  const [value, setValue] = useState(defaultValue);
  // The page already shows the results of the words in its address, so the list
  // under the box only opens once something is typed or chosen here.
  const [touched, setTouched] = useState(false);
  const [category, setCategory] = useState(selectedCategory || "all");
  const [filterOpen, setFilterOpen] = useState(false);

  const query = value.trim();
  // With the category in the URL the page below already lists that category, so
  // this only searches once something is typed.
  const active =
    touched &&
    (query.length > 1 || (!query && category !== "all" && !syncCategoryToUrl));
  const { found, error, searching } = useSuggestions(
    active
      ? suggestUrl({
          query,
          kind: mode === "poets" ? "poets" : "all",
          category: category === "all" ? "" : category,
          limit: mode === "poets" ? 8 : 20,
        })
      : null,
  );
  const poems = found?.poems ?? [];
  const poets = found?.poets ?? [];
  const isEmpty = mode === "poets" ? poets.length === 0 : poems.length === 0;

  function handleCategoryChange(nextCategory: string) {
    setCategory(nextCategory);
    setTouched(true);
    if (syncCategoryToUrl) {
      const params = new URLSearchParams(window.location.search);
      if (nextCategory === "all") params.delete("category");
      else params.set("category", nextCategory);
      params.delete("page");
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    }
  }

  const getCategoryLabel = (item: CategorySearchItem) => {
    if (locale === "am") return item.name_am || item.name_en || "";
    return item.name_en || item.name_am || "";
  };
  const selectedCategoryItem =
    category === "all"
      ? null
      : categories.find((item) => item.id === category) ?? null;

  return (
    // Enter opens the full results; without JavaScript the form does the same.
    <form
      action={mode === "poets" ? "/poets" : "/search"}
      onSubmit={(event) => {
        event.preventDefault();
        if (mode === "poems" && query) {
          router.push(`/search?q=${encodeURIComponent(query)}`);
        } else if (mode === "poets") {
          setTouched(false);
          router.push(query ? `/poets?q=${encodeURIComponent(query)}` : "/poets");
        }
      }}
      className="w-full"
    >
      <div
        className={
          mode === "poets"
            ? "grid grid-cols-1 items-center gap-2"
            : "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_13rem]"
        }
      >
        <div className="relative min-w-0">
          {/* The search is debounced and hits the network, so the field's
              magnifier becomes the standard LoadingSpinner while it runs —
              feedback right where the user is looking, not just in the results
              list far below. */}
          {searching ? (
            <LoadingSpinner className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          ) : (
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          )}
          <Input
            type="search"
            name="q"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setTouched(true);
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-11 pl-9"
          />
        </div>
        {mode === "poems" && categories.length > 0 ? (
          <div className="relative min-w-0">
            <Filter
              className={`pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground ${filterOpen ? "max-sm:hidden" : ""}`}
            />
            <Select
              value={category}
              onValueChange={handleCategoryChange}
              onOpenChange={setFilterOpen}
            >
              <SelectTrigger
                aria-label={tPoems("filterCategory")}
                className="mobile-filter-trigger h-11 min-h-11 w-11 shrink-0 justify-center pl-0 leading-none sm:w-full sm:justify-between sm:pl-9"
              >
                <SelectValue placeholder={tPoems("allCategories")}>
                  {selectedCategoryItem
                    ? getCategoryLabel(selectedCategoryItem)
                    : tPoems("allCategories")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{tPoems("allCategories")}</SelectItem>
                {categories.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {getCategoryLabel(item)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      {active ? (
        <div className="mt-3 space-y-2">
          {error ? (
            <p role="alert" className="px-1 text-sm text-destructive">
              {tResults(error)}
            </p>
          ) : searching && isEmpty ? (
            Array.from({ length: mode === "poets" ? 3 : 4 }, (_, index) => (
              <Card key={index} className="border-primary/15">
                <CardContent className="space-y-2 p-4">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                </CardContent>
              </Card>
            ))
          ) : mode === "poets" && !isEmpty ? (
            poets.map((poet) => (
              <Link key={poet.id} href={poet.href} className="block">
                <Card className="content-card border-primary/15">
                  <CardContent className="p-4">
                    <p className="font-serif font-semibold text-foreground">
                      {poet.nameAm}
                    </p>
                    {poet.nameEn ? (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {poet.nameEn}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              </Link>
            ))
          ) : mode === "poems" && !isEmpty ? (
            poems.map((poem) => (
              <Link key={poem.href} href={poem.href} className="block">
                <Card className="content-card border-primary/15">
                  <CardContent className="p-4">
                    <p className="font-serif font-semibold text-foreground">
                      {poem.title}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {poem.poet}
                    </p>
                    <SearchSnippet
                      parts={poem.snippet}
                      className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6 text-muted-foreground"
                    />
                  </CardContent>
                </Card>
              </Link>
            ))
          ) : (
            <p className="px-1 text-sm text-muted-foreground">
              {mode === "poets"
                ? tPoets("noPoetsTitle")
                : tPoems("noPoemsTitle")}
            </p>
          )}
        </div>
      ) : null}
    </form>
  );
}
