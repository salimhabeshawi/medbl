"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePublicPathname } from "@/components/use-public-pathname";
import { ArrowDownUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { LoadingSpinner } from "@/components/loading-spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

export type ListSort =
  | "date_desc"
  | "date_asc"
  | "alphabetical"
  | "likes_desc"
  | "likes_asc"
  | "poems_desc"
  | "poems_asc"
  | "views_desc";

export function ListSortSelect({
  value,
  options,
  heightClassName = "h-10",
  compact = false,
}: {
  value: ListSort;
  options: ListSort[];
  heightClassName?: "h-10" | "h-11";
  compact?: boolean;
}) {
  const t = useTranslations("Sort");
  const router = useRouter();
  const pathname = usePublicPathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  // The choice shows at once; the list follows when the server answers.
  const [shown, setShown] = useOptimistic(value);

  function changeSort(nextValue: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("sort", nextValue);
    params.delete("page");
    const query = params.toString();
    startTransition(() => {
      setShown(nextValue as ListSort);
      router.push(query ? `${pathname}?${query}` : pathname);
    });
  }

  return (
    <div className="relative min-w-0">
      <span
        className={
          compact
            ? "pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground max-sm:left-1/2 max-sm:-translate-x-1/2"
            : "pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground"
        }
      >
        {pending ? (
          <LoadingSpinner className="size-4" />
        ) : (
          <ArrowDownUp className="size-4" aria-hidden="true" />
        )}
      </span>
      <Select value={shown} onValueChange={changeSort} disabled={pending}>
        <SelectTrigger
          className={
            compact
              ? `${heightClassName} mobile-filter-trigger min-h-11 w-11 shrink-0 justify-center pl-0 leading-none sm:w-full sm:justify-between sm:pl-9`
              : `${heightClassName} w-full min-w-48 pl-9 sm:w-56`
          }
          aria-label={t("label")}
          aria-busy={pending || undefined}
        >
          <SelectValue>{t(shown)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {t(option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
