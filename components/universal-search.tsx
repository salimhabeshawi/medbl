"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePublicPathname } from "@/components/use-public-pathname";
import { Filter, Search } from "lucide-react";
import {
  searchPoems,
  searchPoets,
  type PoetResult,
  type UniversalPoemResult,
} from "@/app/actions";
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
import { displayTitle } from "@/lib/seo/text";
import { poemPath, poetPath } from "@/lib/seo/urls";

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
  const tCommon = useTranslations("Common");
  const tPlaceholder = useTranslations(placeholderKey?.ns ?? "Search");
  const router = useRouter();
  const pathname = usePublicPathname();

  const searchPlaceholder =
    placeholder ||
    (placeholderKey ? tPlaceholder(placeholderKey.k) : tSearch("placeholder"));

  const [value, setValue] = useState(defaultValue);
  const [results, setResults] = useState<UniversalPoemResult[]>([]);
  const [poetResults, setPoetResults] = useState<PoetResult[]>([]);
  const [searching, setSearching] = useState(Boolean(defaultValue.trim()));
  const [category, setCategory] = useState(selectedCategory || "all");
  const [filterOpen, setFilterOpen] = useState(false);

  const visibleResults =
    category === "all"
      ? results
      : results.filter((poem) => poem.category_id === category);

  // With the category in the URL the page below already lists that category, so
  // this only searches once something is typed.
  const active = Boolean(
    value.trim() || (category !== "all" && !syncCategoryToUrl),
  );

  useEffect(() => {
    const nextValue = value.trim();
    if (!active) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      // A failed request ends as "nothing found" instead of an endless spinner.
      const nextResults = await (
        mode === "poets"
          ? searchPoets(nextValue)
          : searchPoems(nextValue, category === "all" ? undefined : category)
      ).catch(() => []);
      if (cancelled) return;
      if (mode === "poets") setPoetResults(nextResults as PoetResult[]);
      else setResults(nextResults as UniversalPoemResult[]);
      setSearching(false);
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [active, category, mode, value]);

  function handleChange(nextValue: string) {
    setValue(nextValue);
    if (nextValue.trim()) setSearching(true);
    else {
      setResults([]);
      setPoetResults([]);
      setSearching(false);
    }
  }

  function handleCategoryChange(nextCategory: string) {
    setCategory(nextCategory);
    setSearching(
      Boolean(value.trim()) || (nextCategory !== "all" && !syncCategoryToUrl),
    );
    if (syncCategoryToUrl) {
      const params = new URLSearchParams(window.location.search);
      if (nextCategory === "all") params.delete("category");
      else params.set("category", nextCategory);
      params.delete("page");
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    }
  }

  function excerpt(body: string): string {
    const compact = body.replace(/\s+/g, " ").trim();
    return compact.length > 140 ? `${compact.slice(0, 140)}...` : compact;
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
        if (mode === "poems" && value.trim()) {
          router.push(`/search?q=${encodeURIComponent(value.trim())}`);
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
          {/* The search RPC is debounced and hits the network, so the field's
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
            onChange={(event) => handleChange(event.target.value)}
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
          {searching ? (
            Array.from({ length: mode === "poets" ? 3 : 4 }, (_, index) => (
              <Card key={index} className="border-primary/15">
                <CardContent className="space-y-2 p-4">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                </CardContent>
              </Card>
            ))
          ) : mode === "poets" && poetResults.length > 0 ? (
            poetResults.map((poet) => (
              <Link key={poet.id} href={poetPath(poet.slug ?? poet.id)} className="block">
                <Card className="content-card border-primary/15">
                  <CardContent className="p-4">
                    <p className="font-serif font-semibold text-foreground">
                      {poet.name_am}
                    </p>
                    {poet.name_en ? (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {poet.name_en}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              </Link>
            ))
          ) : mode === "poems" && visibleResults.length > 0 ? (
            visibleResults.map((poem) => (
              <Link key={poem.id} href={poemPath(poem)} className="block">
                <Card className="content-card border-primary/15">
                  <CardContent className="p-4">
                    <p className="font-serif font-semibold text-foreground">
                      {displayTitle(poem.title, poem.body)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {poem.poet_name_am ||
                        poem.poet_name_en ||
                        tCommon("unknownPoet")}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {excerpt(poem.body)}
                    </p>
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
