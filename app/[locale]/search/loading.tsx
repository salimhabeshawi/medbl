"use client";

import { useSearchParams } from "next/navigation";
import { SearchForm } from "@/components/search-form";
import { LoadingBlock, LoadingView } from "@/components/skeletonize";
import { SearchFrame } from "./view";

/** What a search will find is unknown, so the words stay and a spinner waits below. */
export default function SearchLoading() {
  const query = (useSearchParams().get("q") ?? "").trim();
  return (
    <LoadingView>
      <SearchFrame>
        <SearchForm key={query} defaultValue={query} />
        {query ? <LoadingBlock className="mt-8" /> : null}
      </SearchFrame>
    </LoadingView>
  );
}
