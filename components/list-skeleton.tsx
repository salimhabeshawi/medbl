"use client";

import { Fragment } from "react";
import { useSearchParams } from "next/navigation";
import { CardGrid } from "@/components/card-grid";
import { ListPagination } from "@/components/list-pagination";
import { Blank, LoadingBlock } from "@/components/skeletonize";
import { countOnPage } from "@/lib/outline";
import { parsePage } from "@/lib/seo/urls";

/**
 * One page of a list, blanked, with as many cards as the page in the address will
 * have. When the address narrows the list in a way nobody has counted yet, it shows a
 * spinner instead of guessing.
 */
export function ListSkeleton({
  items,
  total,
  perPage,
  uncounted = [],
  categoryTotals,
  layout = "grid",
  empty,
}: {
  /** The first page's cards with outlined data. */
  items: React.ReactNode[];
  total: number;
  perPage: number;
  /** Search params that make the total unknown. */
  uncounted?: string[];
  /** Totals behind ?category=, by id. */
  categoryTotals?: Record<string, number>;
  layout?: "grid" | "stack";
  /** What the page shows when the list is known to be empty. */
  empty?: React.ReactNode;
}) {
  const params = useSearchParams();
  const page = parsePage(params.get("page") ?? undefined);
  const category = params.get("category") ?? "";
  const all = categoryTotals && category ? (categoryTotals[category] ?? 0) : total;
  const count = countOnPage(all, perPage, page);
  if (uncounted.some((key) => params.get(key))) return <LoadingBlock />;
  if (all === 0 && empty) return empty;
  if (count === 0 || items.length === 0) return <LoadingBlock />;
  const cards = Array.from({ length: count }, (_, index) => (
    <Fragment key={index}>{items[index % items.length]}</Fragment>
  ));
  return (
    <Blank>
      {layout === "grid" ? <CardGrid>{cards}</CardGrid> : <div className="space-y-3">{cards}</div>}
      <ListPagination page={page} totalPages={Math.ceil(all / perPage)} href={() => "#"} />
    </Blank>
  );
}
