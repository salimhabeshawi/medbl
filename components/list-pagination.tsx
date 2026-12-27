import { LocalizedPagination } from "@/components/i18n/localized";

/**
 * Page numbers to show: every page when there are few, otherwise the first and
 * last page plus the current one and its neighbours, with ellipses in between.
 */
function pageItems(page: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const sorted = [...new Set([1, totalPages, page - 1, page, page + 1])]
    .filter((candidate) => candidate >= 1 && candidate <= totalPages)
    .sort((a, b) => a - b);
  const items: (number | "ellipsis")[] = [];
  let previous = 0;
  for (const candidate of sorted) {
    if (previous && candidate - previous > 1) items.push("ellipsis");
    items.push(candidate);
    previous = candidate;
  }
  return items;
}

/** Real links to every page, so crawlers can follow them. */
export function ListPagination({
  page,
  totalPages,
  href,
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  return (
    <LocalizedPagination
      page={page}
      totalPages={totalPages}
      prevHref={page > 1 ? href(page - 1) : undefined}
      nextHref={page < totalPages ? href(page + 1) : undefined}
      items={pageItems(page, totalPages).map((item, index) =>
        item === "ellipsis"
          ? { type: "ellipsis" as const, key: `ellipsis-${index}` }
          : { type: "page" as const, page: item, href: href(item) },
      )}
    />
  );
}
