import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { LinkChips } from "@/components/link-chips";
import { ListPagination } from "@/components/list-pagination";
import { SearchForm } from "@/components/search-form";
import { SearchSnippet } from "@/components/search-snippet";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { LocalizedCategory, LocalizedEmptyState, T } from "@/components/i18n/localized";
import { MAX_RESULTS, searchEverything } from "@/lib/public/search";
import { publicMetadata } from "@/lib/seo/metadata";
import { displayTitle, pageTitle } from "@/lib/seo/text";
import { categoryPath, parsePage, poemPath, poetPath } from "@/lib/seo/urls";

const PAGE_SIZE = 20;
const MAX_PAGE = MAX_RESULTS / PAGE_SIZE;

const resultsHref = (query: string, page = 1) =>
  `/search?q=${encodeURIComponent(query)}${page > 1 ? `&page=${page}` : ""}`;

// Result pages are never indexed: the poems themselves are.
export const metadata: Metadata = publicMetadata({
  path: "/search",
  title: pageTitle("የአማርኛ ግጥም ፍለጋ"),
  description:
    "የሚያስታውሱትን ስንኝ፣ የግጥም ርዕስ ወይም የገጣሚ ስም በመጻፍ የአማርኛ ግጥሞችን በመድብል ይፈልጉ።",
  index: false,
});

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = (Array.isArray(params.q) ? params.q[0] : params.q) ?? "";
  const page = Math.min(parsePage(params.page), MAX_PAGE);
  const result = await searchEverything(raw, {
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  const { query } = result;
  // A page past the end (an old link, or fewer results than before) would claim
  // that nothing was found.
  if (result.ok && query && page > 1 && result.poems.length === 0) {
    redirect(resultsHref(query));
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        <T ns="SearchPage" k="title" />
      </h1>
      <p className="mb-6 text-sm leading-7 text-muted-foreground">
        <T ns="SearchPage" k="intro" />
      </p>
      <SearchForm key={query} defaultValue={query} />

      {!result.ok ? (
        <Alert variant="destructive" className="mt-8">
          <AlertTriangle aria-hidden="true" />
          <AlertDescription>
            <T ns="SearchPage" k={result.reason === "rate-limited" ? "tooMany" : "error"} />
          </AlertDescription>
        </Alert>
      ) : !query ? null : result.poems.length + result.poets.length + result.categories.length === 0 ? (
        <div className="mt-8">
          <LocalizedEmptyState
            ns="SearchPage"
            titleKey="noResultsTitle"
            descKey="noResultsDesc"
          />
        </div>
      ) : (
        <>
          <p role="status" className="mb-4 mt-8 text-sm text-muted-foreground">
            <T
              ns="SearchPage"
              k={result.total >= MAX_RESULTS ? "manyResults" : "results"}
              values={{ count: result.total + (result.total >= MAX_RESULTS ? 0 : result.poets.length + result.categories.length) }}
            />
          </p>
          {result.poems.length > 0 ? (
            <section className="mb-10">
              <h2 className="mb-4 text-2xl font-semibold"><T ns="SearchPage" k="poems" /></h2>
              <ol className="space-y-3">
                {result.poems.map((poem) => (
                  <li key={poem.id}>
                    <Card className="content-card border-border bg-card py-0 shadow-none">
                      <Link
                        href={poemPath({ number: poem.poem_number, slug: poem.slug })}
                        className="block rounded-xl"
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="min-w-0 font-semibold">
                              {displayTitle(poem.title, poem.body)}
                            </h3>
                            {poem.match_type === "similar" ? (
                              <Badge variant="outline" className="shrink-0">
                                <T ns="SearchPage" k="similar" />
                              </Badge>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm text-secondary">{poem.poet_name_am}</p>
                          <SearchSnippet
                            parts={poem.snippet ?? []}
                            className="mt-2 block whitespace-pre-line text-sm leading-7 text-muted-foreground"
                          />
                        </CardContent>
                      </Link>
                    </Card>
                  </li>
                ))}
              </ol>
              <ListPagination
                page={page}
                totalPages={Math.min(MAX_PAGE, Math.ceil(result.total / PAGE_SIZE))}
                href={(target) => resultsHref(query, target)}
              />
            </section>
          ) : null}
          {result.poets.length > 0 ? (
            <section className="mb-10">
              <h2 className="mb-4 text-2xl font-semibold"><T ns="SearchPage" k="poets" /></h2>
              <LinkChips
                items={result.poets.map((poet) => ({
                  href: poetPath(poet.slug),
                  label: poet.name_am,
                  count: Number(poet.poem_count),
                }))}
              />
            </section>
          ) : null}
          {result.categories.length > 0 ? (
            <section>
              <h2 className="mb-4 text-2xl font-semibold"><T ns="SearchPage" k="categories" /></h2>
              <LinkChips
                items={result.categories.map((category) => ({
                  href: categoryPath(category.slug),
                  label: <LocalizedCategory nameAm={category.name_am} nameEn={category.name_en} />,
                  count: Number(category.poem_count),
                }))}
              />
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
