import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { ListPagination } from "@/components/list-pagination";
import { listCategories, listPoems, toPoemCard, type PoemSort } from "@/lib/public/data";
import { collectionLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { displayTitle, pageTitle } from "@/lib/seo/text";
import { absoluteUrl, isUuid, pagePath, parsePage, poemPath } from "@/lib/seo/urls";
import { UniversalSearch } from "@/components/universal-search";
import { PoemCard } from "@/components/poem-card";
import { PostPoemAction } from "@/components/post-poem-action";
import { ListSortSelect, type ListSort } from "@/components/list-sort-select";
import {
  LocalizedCategory,
  LocalizedEmptyState,
  T,
} from "@/components/i18n/localized";

// 12 poems per page: 3-column grid × 4 rows on desktop.
const PAGE_SIZE = 12;

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function pageUrl(params: {
  q: string;
  category: string;
  tag: string;
  page: number;
  sort: ListSort;
}): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.category) search.set("category", params.category);
  if (params.tag) search.set("tag", params.tag);
  if (params.sort !== "date_desc") search.set("sort", params.sort);
  if (params.page > 1) search.set("page", String(params.page));
  const qs = search.toString();
  return qs ? `/poems?${qs}` : "/poems";
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Only the plain list and its pages are for search engines. Searches, filters,
// and other orders show the same poems again.
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const plain = Object.keys(query).every((key) => key === "page");
  const page = plain ? parsePage(query.page) : 1;
  return publicMetadata({
    path: pagePath("/poems", page),
    title: pageTitle(`አማርኛ ግጥሞች — ሁሉም ግጥሞች${page > 1 ? ` — ገጽ ${page}` : ""}`),
    description: `በመድብል የታተሙ ሁሉም የአማርኛ ግጥሞች${page > 1 ? ` (ገጽ ${page})` : ""}፣ ከአዲሱ ጀምሮ። እያንዳንዱን ግጥም ከገጣሚው ስም ጋር በሙሉ ያንብቡ፣ በመደብ ይለዩ ወይም በስንኝ ይፈልጉ።`,
    index: plain,
  });
}

export default async function PoemsPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = param(params.q).trim();
  // An old or broken filter value means "no such category", not an error.
  const category = isUuid(param(params.category)) ? param(params.category) : "";
  const tag = param(params.tag);
  const page = parsePage(params.page);
  const requestedSort = param(params.sort);
  const sort = [
    "date_desc",
    "date_asc",
    "alphabetical",
    "likes_desc",
    "likes_asc",
  ].includes(requestedSort)
    ? (requestedSort as PoemSort & ListSort)
    : "date_desc";

  const [{ poems, total }, categories] = await Promise.all([
    listPoems({
      sort,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      query: q,
      categoryId: category,
      tag,
    }),
    listCategories(),
  ]);
  // A page past the end (an old link, or a list that got shorter) would look
  // like an empty collection.
  if (page > 1 && poems.length === 0) {
    redirect(pageUrl({ q, category, tag, page: 1, sort }));
  }
  const selectedCategoryObj = categories.find((c) => c.id === category);
  const isPlainList = Object.keys(params).every((key) => key === "page");

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      {isPlainList ? (
        <JsonLd
          data={collectionLd({
            url: absoluteUrl(pagePath("/poems", page)),
            name: "አማርኛ ግጥሞች",
            items: poems.map((poem) => ({
              name: displayTitle(poem.title, poem.body),
              url: absoluteUrl(poemPath({ number: poem.poem_number, slug: poem.slug })),
            })),
          })}
        />
      ) : null}
      <Breadcrumbs
        items={[{ name: "ግጥሞች", href: "/poems", label: <T ns="Poems" k="heading" /> }]}
      />
      <h1 className="mb-6 text-3xl font-bold"><T ns="Poems" k="heading" /></h1>

      <div className="mb-6">
        <UniversalSearch
          key={category || "all"}
          defaultValue={q}
          categories={categories}
          selectedCategory={category}
          syncCategoryToUrl
        />
        <div className="mt-4 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <ListSortSelect
            value={sort}
            options={[
              "date_desc",
              "date_asc",
              "alphabetical",
              "likes_desc",
              "likes_asc",
            ]}
          />
          <PostPoemAction />
        </div>
      </div>

      {(q || category || tag) && (
        <p className="mb-4 text-sm text-muted-foreground flex flex-wrap items-center gap-1.5">
          <span><T ns="Poems" k="filterCategory" />:</span>
          {q ? (
            <span className="rounded bg-muted px-2 py-0.5 text-muted-foreground">
              “{q}”
            </span>
          ) : null}
          {category ? (
            <span className="rounded bg-muted px-2 py-0.5 text-muted-foreground">
              <LocalizedCategory
                nameAm={selectedCategoryObj?.name_am}
                nameEn={selectedCategoryObj?.name_en}
                fallback={category}
              />
            </span>
          ) : null}
          {tag ? (
            <span className="rounded bg-muted px-2 py-0.5 text-muted-foreground">
              #{tag}
            </span>
          ) : null}
          <Link href="/poems" className="underline ml-1">
            <T ns="Common" k="cancel" />
          </Link>
        </p>
      )}

      {poems.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <h2 className="sr-only"><T ns="SearchPage" k="poems" /></h2>
          {poems.map((poem) => (
            <PoemCard key={poem.id} {...toPoemCard(poem)} showFavoriteCount={false} />
          ))}
        </div>
      ) : (
        <LocalizedEmptyState
          ns="Poems"
          titleKey="noPoemsTitle"
          descKey="noPoemsDesc"
        />
      )}

      <ListPagination
        page={page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
        href={(target) => pageUrl({ q, category, tag, page: target, sort })}
      />
    </div>
  );
}
