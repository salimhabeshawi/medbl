"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, LayoutGrid, Search, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LoadingSpinner } from "@/components/loading-spinner";
import { SearchSnippet } from "@/components/search-snippet";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Named = { href: string; nameAm: string | null; nameEn: string | null };
type Suggestions = {
  total: number;
  poems: { href: string; title: string; poet: string; snippet: { t: string; h: boolean }[] }[];
  poets: Named[];
  categories: Named[];
};
type Answer = { query: string; found?: Suggestions; error?: "error" | "tooMany" };

const DELAY = 250;

/**
 * The search box in the header. Suggestions come while typing; Enter opens the
 * full results. Arrow keys move through the suggestions.
 */
export function SearchDialog() {
  const t = useTranslations("SearchPage");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const query = value.trim();
  const current = answer?.query === query ? answer : null;
  const searching = query.length > 1 && !current;

  useEffect(() => {
    if (!open || query.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/suggest?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (response.ok) setAnswer({ query, found: await response.json() });
        else setAnswer({ query, error: response.status === 429 ? "tooMany" : "error" });
      } catch {
        if (!controller.signal.aborted) setAnswer({ query, error: "error" });
      }
    }, DELAY);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, query]);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  const resultsHref = `/search?q=${encodeURIComponent(query)}`;
  const nameOf = ({ nameAm, nameEn }: Named) =>
    (locale === "am" ? nameAm || nameEn : nameEn || nameAm) ?? "";
  const found = current?.found;
  const nothing = found && !found.poems.length && !found.poets.length && !found.categories.length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          className="border-border bg-background text-foreground"
          aria-label={t("open")}
        >
          <Search />
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="top-4 w-[calc(100%-2rem)] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 sm:top-[12vh]"
      >
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("intro")}</DialogDescription>
        {/* The server has already matched and sorted. */}
        <Command shouldFilter={false} label={t("title")}>
          <CommandInput
            value={value}
            onValueChange={setValue}
            placeholder={t("placeholder")}
            icon={searching ? <LoadingSpinner /> : undefined}
          />
          <CommandList className="max-h-[min(28rem,70svh)]" aria-busy={searching || undefined}>
            {query.length < 2 ? (
              <p className="p-4 text-sm text-muted-foreground">{t("suggestionsHint")}</p>
            ) : (
              <CommandGroup>
                <CommandItem value="see-all" onSelect={() => go(resultsHref)}>
                  <Search className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0 truncate">
                    {t("seeAll")}: <span className="font-medium">{query}</span>
                  </span>
                </CommandItem>
              </CommandGroup>
            )}
            {current?.error ? (
              <p role="alert" className="px-4 pb-4 text-sm text-destructive">
                {t(current.error)}
              </p>
            ) : null}
            {nothing ? (
              <p className="px-4 pb-4 text-sm leading-6 text-muted-foreground">
                {t("noResultsTitle")}። {t("noResultsDesc")}
              </p>
            ) : null}
            {found?.poems.length ? (
              <CommandGroup heading={t("poems")}>
                {found.poems.map((poem) => (
                  <CommandItem key={poem.href} value={poem.href} onSelect={() => go(poem.href)}>
                    <BookOpen className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {poem.title}
                        <span className="font-normal text-muted-foreground"> · {poem.poet}</span>
                      </span>
                      <SearchSnippet
                        parts={poem.snippet}
                        className="line-clamp-2 whitespace-pre-line text-xs leading-5 text-muted-foreground"
                      />
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {found?.poets.length ? (
              <CommandGroup heading={t("poets")}>
                {found.poets.map((poet) => (
                  <CommandItem key={poet.href} value={poet.href} onSelect={() => go(poet.href)}>
                    <UserRound className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate">{poet.nameAm ?? poet.nameEn}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {found?.categories.length ? (
              <CommandGroup heading={t("categories")}>
                {found.categories.map((category) => (
                  <CommandItem
                    key={category.href}
                    value={category.href}
                    onSelect={() => go(category.href)}
                  >
                    <LayoutGrid className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate">{nameOf(category)}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
