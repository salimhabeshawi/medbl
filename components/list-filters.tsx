"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePublicPathname } from "@/components/use-public-pathname";
import { SlidersHorizontal, X } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Button } from "./ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { useLocale, useTranslations } from "next-intl";
import type { ListFilterOption } from "@/lib/filter-options";
import { ListSortSelect, type ListSort } from "./list-sort-select";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

// Radix Select rejects "" as an item value, so "all" is the sentinel for
// "no filter applied". Category and poet ids are uuids, never "all".
const ALL = "all";

const PHONE = "(max-width: 639px)";
function onPhoneChange(notify: () => void) {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/**
 * Category + poet filters for a user's own list (/my-submissions,
 * /favorites). The options are computed server-side from that user's rows
 * and passed in; the selected values live in the URL (`?category=` /
 * `?poet=`) so the filter state survives a refresh and is shareable. They open in a
 * small panel under the button, on phones in one that slides up from the bottom.
 */
export function ListFilters({
  categoryOptions,
  poetOptions,
  categoryValue,
  poetValue,
  sortValue,
  sortOptions,
  className,
  toolbar = false,
}: {
  categoryOptions: ListFilterOption[];
  poetOptions: ListFilterOption[];
  categoryValue: string;
  poetValue: string;
  sortValue?: ListSort;
  sortOptions?: readonly ListSort[];
  className?: string;
  /** Beside a search field: as high as the field, and only the icon on phones. */
  toolbar?: boolean;
}) {
  const locale = useLocale();
  const tFilters = useTranslations("Filters");
  const tSort = useTranslations("Sort");
  const tCommon = useTranslations("Common");

  function optionLabel(option: ListFilterOption) {
    if (option.labelAm || option.labelEn) {
      return (locale === "am" ? option.labelAm || option.labelEn : option.labelEn || option.labelAm) || option.label || tCommon("unknownPoet");
    }
    return option.label || tCommon("unknownPoet");
  }
  const selectedCategoryOption = categoryValue
    ? categoryOptions.find((option) => option.id === categoryValue) ?? null
    : null;
  const selectedPoetOption = poetValue
    ? poetOptions.find((option) => option.id === poetValue) ?? null
    : null;
  const router = useRouter();
  const pathname = usePublicPathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  // The spinner sits beside the choice that was just made.
  const [changed, setChanged] = useState<"category" | "poet" | null>(null);
  const isPhone = useSyncExternalStore(
    onPhoneChange,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );

  const hasActiveFilter = Boolean(categoryValue || poetValue);
  // A value coming from the URL still renders its select even if the option
  // list came back empty, so the stale filter stays visible and clearable.
  const showCategory = categoryOptions.length > 0 || Boolean(categoryValue);
  const showPoet = poetOptions.length > 0 || Boolean(poetValue);

  if (!showCategory && !showPoet && !sortValue) return null;

  // Rebuild from the current query string so unrelated params (pagination,
  // the favorites search `q`, ...) survive a filter change.
  function pushParams(params: URLSearchParams) {
    const query = params.toString();
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname));
  }

  function applyFilter(key: "category" | "poet", value: string) {
    setChanged(key);
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== ALL) params.set(key, value);
    else params.delete(key);
    // A different filter means a different result set — never keep a page.
    params.delete("page");
    pushParams(params);
  }

  function clearFilters() {
    setChanged(null);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("category");
    params.delete("poet");
    params.delete("page");
    pushParams(params);
  }

  const trigger = (
    <Button
      type="button"
      variant="outline"
      size={toolbar ? "default" : "sm"}
      aria-label={toolbar ? tFilters("filtersAndSort") : undefined}
      className={toolbar ? "relative h-11 gap-2 bg-card px-4 max-sm:w-11 max-sm:px-0" : "gap-2"}
    >
      {pending ? <LoadingSpinner /> : <SlidersHorizontal className="size-4" />}
      <span className={toolbar ? "max-sm:hidden" : undefined}>{tFilters("filtersAndSort")}</span>
      {hasActiveFilter ? (
        <span
          className={`rounded-full bg-primary px-1.5 text-xs text-primary-foreground ${toolbar ? "max-sm:absolute max-sm:-top-1.5 max-sm:-right-1.5" : ""}`}
        >
          {[categoryValue, poetValue].filter(Boolean).length}
        </span>
      ) : null}
    </Button>
  );
  const fields = (
    <div className="flex flex-col gap-4 [&_[data-slot=select-trigger]]:w-full">
      {showCategory ? (
        <div className="flex flex-col gap-2 text-sm font-medium">
          <span className="flex items-center gap-2">
            {tFilters("filterCategory")}
            {pending && changed === "category" ? <LoadingSpinner className="size-4 text-primary" /> : null}
          </span>
          <Select
            value={categoryValue || ALL}
            onValueChange={(value) => applyFilter("category", value)}
            disabled={pending}
          >
            <SelectTrigger
              className="h-10 w-full"
              aria-label={tFilters("filterCategory")}
            >
              <SelectValue placeholder={tFilters("allCategories")}>
                {selectedCategoryOption
                  ? optionLabel(selectedCategoryOption)
                  : tFilters("allCategories")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>
                {tFilters("allCategories")}
              </SelectItem>
              {categoryOptions.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {optionLabel(option)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {showPoet ? (
        <div className="flex flex-col gap-2 text-sm font-medium">
          <span className="flex items-center gap-2">
            {tFilters("filterPoet")}
            {pending && changed === "poet" ? <LoadingSpinner className="size-4 text-primary" /> : null}
          </span>
          <Select
            value={poetValue || ALL}
            onValueChange={(value) => applyFilter("poet", value)}
            disabled={pending}
          >
            <SelectTrigger
              className="h-10 w-full"
              aria-label={tFilters("filterPoet")}
            >
              <SelectValue placeholder={tFilters("allPoets")}>
                {selectedPoetOption
                  ? selectedPoetOption.label || tCommon("unknownPoet")
                  : tFilters("allPoets")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{tFilters("allPoets")}</SelectItem>
              {poetOptions.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label || tCommon("unknownPoet")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {sortValue && sortOptions ? (
        <div className="flex flex-col gap-2 text-sm font-medium">
          <span>{tSort("label")}</span>
          <ListSortSelect value={sortValue} options={[...sortOptions]} />
        </div>
      ) : null}
      {hasActiveFilter ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={clearFilters}
          disabled={pending}
          className="self-start"
        >
          {pending ? <LoadingSpinner /> : <X className="size-4" />} {tFilters("clearFilters")}
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className={className ?? "mb-6"}>
      {isPhone ? (
        <Sheet>
          <SheetTrigger asChild>{trigger}</SheetTrigger>
          <SheetContent
            side="bottom"
            aria-describedby={undefined}
            overlayClassName="supports-backdrop-filter:backdrop-blur-none"
            className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          >
            <SheetHeader className="px-0">
              <SheetTitle>{tFilters("filtersAndSort")}</SheetTitle>
            </SheetHeader>
            {fields}
          </SheetContent>
        </Sheet>
      ) : (
        <Popover>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent align="end" className="p-4" aria-label={tFilters("filtersAndSort")}>
            {fields}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
