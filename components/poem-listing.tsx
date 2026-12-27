import { notFound } from "next/navigation";
import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { ListPagination } from "@/components/list-pagination";
import { PoemCard } from "@/components/poem-card";
import { LocalizedEmptyState, T } from "@/components/i18n/localized";
import { listPoems, toPoemCard } from "@/lib/public/data";
import { collectionLd } from "@/lib/seo/json-ld";
import { displayTitle } from "@/lib/seo/text";
import { absoluteUrl, pagePath, poemPath } from "@/lib/seo/urls";

export const LISTING_PAGE_SIZE = 12;

/** A titled, paginated list of poems: categories, letters, and collections. */
export async function PoemListing({
  path,
  name,
  heading,
  intro,
  crumbs,
  page,
  pageSize = LISTING_PAGE_SIZE,
  query,
}: {
  path: string;
  /** Amharic, for search engines. */
  name: string;
  heading: React.ReactNode;
  intro?: React.ReactNode;
  crumbs: Crumb[];
  page: number;
  pageSize?: number;
  query: Omit<Parameters<typeof listPoems>[0], "limit" | "offset">;
}) {
  const { poems, total } = await listPoems({
    ...query,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  if (page > 1 && poems.length === 0) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd
        data={collectionLd({
          url: absoluteUrl(pagePath(path, page)),
          name,
          items: poems.map((poem) => ({
            name: displayTitle(poem.title, poem.body),
            url: absoluteUrl(poemPath({ number: poem.poem_number, slug: poem.slug })),
          })),
        })}
      />
      <Breadcrumbs items={crumbs} />
      <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">{heading}</h1>
      {intro ? (
        <p className="mb-8 max-w-2xl text-sm leading-7 text-muted-foreground">{intro}</p>
      ) : null}
      {poems.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <h2 className="sr-only"><T ns="SearchPage" k="poems" /></h2>
          {poems.map((poem) => (
            <PoemCard key={poem.id} {...toPoemCard(poem)} />
          ))}
        </div>
      ) : (
        <LocalizedEmptyState ns="Hubs" titleKey="emptyTitle" descKey="emptyDesc" />
      )}
      <ListPagination
        page={page}
        totalPages={Math.ceil(total / pageSize)}
        href={(target) => pagePath(path, target)}
      />
    </div>
  );
}
