import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CardGrid } from "@/components/card-grid";
import { JsonLd } from "@/components/json-ld";
import { ListPagination } from "@/components/list-pagination";
import { listCategories, listPoems, toPoemCard } from "@/lib/public/data";
import { collectionLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { displayTitle, pageTitle } from "@/lib/seo/text";
import { absoluteUrl, isUuid, pagePath, parsePage, poemPath } from "@/lib/seo/urls";
import { PoemCard } from "@/components/poem-card";
import { POEM_SORTS } from "@/lib/list-sorts";
import type { ListSort } from "@/components/list-sort-select";
import { LocalizedEmptyState } from "@/components/i18n/localized";
import { PAGE_SIZE, PoemsFrame } from "./view";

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
  const sort = POEM_SORTS.find((option) => option === requestedSort) ?? POEM_SORTS[0];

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
  const isPlainList = Object.keys(params).every((key) => key === "page");

  return (
    <PoemsFrame categories={categories}>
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
      {poems.length > 0 ? (
        <CardGrid title="poems">
          {poems.map((poem) => (
            <PoemCard key={poem.id} {...toPoemCard(poem)} showFavoriteCount={false} />
          ))}
        </CardGrid>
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
    </PoemsFrame>
  );
}
