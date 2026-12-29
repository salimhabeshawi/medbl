import { notFound } from "next/navigation";
import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs";
import { CardGrid } from "@/components/card-grid";
import { JsonLd } from "@/components/json-ld";
import { ListPagination } from "@/components/list-pagination";
import { ListSkeleton } from "@/components/list-skeleton";
import { PoemCard } from "@/components/poem-card";
import { LoadingBlock, PageTitle } from "@/components/skeletonize";
import { LocalizedEmptyState } from "@/components/i18n/localized";
import { cardOutline } from "@/lib/outline";
import { listPoems, toPoemCard } from "@/lib/public/data";
import { collectionLd } from "@/lib/seo/json-ld";
import { displayTitle } from "@/lib/seo/text";
import { absoluteUrl, pagePath, poemPath } from "@/lib/seo/urls";

export const LISTING_PAGE_SIZE = 12;

const EMPTY = <LocalizedEmptyState ns="Hubs" titleKey="emptyTitle" descKey="emptyDesc" />;

type ListingProps = {
  path: string;
  /** Amharic, for search engines. */
  name: string;
  heading: React.ReactNode;
  intro?: React.ReactNode;
  crumbs: Crumb[];
  pageSize?: number;
  query: Omit<Parameters<typeof listPoems>[0], "limit" | "offset">;
};

/** Heading and introduction of a list, shared by the pages and their loading states. */
export function ListingFrame({
  heading,
  intro,
  crumbs,
  children,
}: Pick<ListingProps, "heading" | "intro" | "crumbs"> & { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs items={crumbs} />
      <PageTitle
        className={`${intro ? "mb-3" : "mb-8"} text-3xl font-semibold tracking-tight sm:text-4xl`}
      >
        {heading}
      </PageTitle>
      {intro ? (
        <p className="mb-8 max-w-2xl text-sm leading-7 text-muted-foreground">{intro}</p>
      ) : null}
      {children}
    </div>
  );
}

/** A titled, paginated list of poems: categories, letters, and collections. */
export async function PoemListing({
  path,
  name,
  page,
  pageSize = LISTING_PAGE_SIZE,
  query,
  ...frame
}: ListingProps & { page: number }) {
  const { poems, total } = await listPoems({
    ...query,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  if (page > 1 && poems.length === 0) notFound();

  return (
    <ListingFrame {...frame}>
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
      {poems.length > 0 ? (
        <CardGrid title="poems">
          {poems.map((poem) => (
            <PoemCard key={poem.id} {...toPoemCard(poem)} />
          ))}
        </CardGrid>
      ) : (
        EMPTY
      )}
      <ListPagination
        page={page}
        totalPages={Math.ceil(total / pageSize)}
        href={(target) => pagePath(path, target)}
      />
    </ListingFrame>
  );
}

/** The same list while it loads. Takes the props of PoemListing. */
export async function PoemListingSkeleton({
  pageSize = LISTING_PAGE_SIZE,
  query,
  heading,
  intro,
  crumbs,
}: ListingProps) {
  const first = await listPoems({ ...query, limit: pageSize, offset: 0 }).catch(() => null);
  return (
    <ListingFrame heading={heading} intro={intro} crumbs={crumbs}>
      {first ? (
        <ListSkeleton
          total={first.total}
          perPage={pageSize}
          items={first.poems.map((poem) => (
            <PoemCard
              key={poem.id}
              {...cardOutline(toPoemCard(poem), displayTitle(poem.title, poem.body))}
            />
          ))}
          empty={EMPTY}
        />
      ) : (
        <LoadingBlock />
      )}
    </ListingFrame>
  );
}
