"use client";

import { useEffect, useRef, useState } from "react";
import { useSuggestions } from "@/components/use-suggestions";
import { suggestUrl, type PoetResult, type SuggestedPoet } from "@/lib/suggestions";
import { X, Search, UserRoundPlus } from "lucide-react";
import { Button } from "./ui/button";
import { useTranslations } from "next-intl";
import { Input } from "./ui/input";
import { LoadingSpinner } from "./loading-spinner";
import { Skeleton } from "./ui/skeleton";

export function PoetSelect({
  value,
  onChange,
  onRequestNew,
}: {
  value: PoetResult | null;
  onChange: (poet: PoetResult | null) => void;
  onRequestNew?: () => void;
}) {
  const tSubmit = useTranslations("Submit");
  const [query, setQuery] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  // Searching stays live even while a poet is selected, so a pre-selected
  // default (Folk poetry) can be swapped without clearing the field first.
  const trimmed = query.trim();
  const { found, searching } = useSuggestions(
    trimmed.length > 1 ? suggestUrl({ query: trimmed, kind: "poets", limit: 8 }) : null,
  );
  const results = found?.poets ?? [];
  const open = trimmed.length > 1 && !dismissed;

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setDismissed(true);
      }
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && open) {
      // Never picks from the list of an earlier, half-typed name.
      e.preventDefault();
      if (!searching && results.length > 0) choose(results[0]);
    }
    if (e.key === "Escape") setDismissed(true);
  }

  function choose(poet: SuggestedPoet) {
    onChange({ id: poet.id, name_am: poet.nameAm, name_en: poet.nameEn });
    setQuery("");
  }

  function deselect() {
    onChange(null);
    setQuery("");
  }

  return (
    <div ref={boxRef} className="relative z-40">
      {/* The chosen poets.id is what actually gets submitted. There is no
          free-text poet field here — new poets go through the separate
          inline proposal fields rendered by the parent form. */}
      <input type="hidden" name="poet_id" value={value?.id ?? ""} />

      {value ? (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-card px-3 py-3 text-sm shadow-sm ${value ? "mb-2" : ""}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Search className="size-3.5" />
            </span>
            <span className="truncate font-medium">
              {value.name_am}
              {value.name_en ? ` (${value.name_en})` : ""}
            </span>
          </span>
          <Button
            type="button"
            onClick={deselect}
            variant="ghost"
            size="icon-sm"
            aria-label={tSubmit("removeTag")}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : null}

      {/* The search box stays rendered below the selected chip, so a
          pre-selected default can be replaced by a specific poet at any time
          without clearing the field first. */}
      {/* Searching goes through /api/suggest, so the field's
          magnifier becomes the standard LoadingSpinner while it is in flight —
          consistent with the header search. */}
      <div className="relative">
        {searching ? (
          <LoadingSpinner className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        ) : (
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        )}
        <Input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setDismissed(false);
          }}
          onFocus={() => setDismissed(false)}
          onKeyDown={handleKeyDown}
          placeholder={tSubmit("searchPoetPlaceholder")}
          autoComplete="off"
          aria-label={tSubmit("searchPoetPlaceholder")}
          className="h-11 pl-9"
        />
      </div>
      {open ? (
        <ul className="absolute left-0 right-0 z-50 mt-2 max-h-72 overflow-y-auto rounded-xl border border-primary/15 bg-card p-1 shadow-xl">
          {searching && results.length === 0 ? (
            Array.from({ length: 3 }, (_, index) => (
              <li key={index} className="flex items-center gap-3 px-3 py-3">
                <Skeleton className="size-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </li>
            ))
          ) : results.length === 0 ? (
            <li className="px-3 py-3 text-sm text-muted-foreground">
              {tSubmit("noPoetsFound")}
            </li>
          ) : (
            results.map((poet) => (
              <li key={poet.id}>
                <button
                  type="button"
                  onClick={() => choose(poet)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition hover:bg-accent"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                    <UserRoundPlus className="size-4" />
                  </span>
                  <span>
                    <span className="block font-medium">{poet.nameAm}</span>
                    {poet.nameEn ? (
                      <span className="block text-xs text-muted-foreground">
                        {poet.nameEn}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))
          )}
          {onRequestNew ? (
            <li className="border-t border-border/70 px-3 py-2">
              <button
                type="button"
                onClick={() => {
                  setDismissed(true);
                  onRequestNew();
                }}
                className="inline-flex items-center gap-2 text-xs font-medium text-primary hover:underline"
              >
                <UserRoundPlus className="size-3.5" />{" "}
                {tSubmit("proposePoetToggle")}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
