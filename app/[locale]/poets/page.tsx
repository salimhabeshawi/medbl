import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { ListPagination } from "@/components/list-pagination";
import { listPoets } from "@/lib/public/data";
import { collectionLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { absoluteUrl, pagePath, parsePage, poetPath } from "@/lib/seo/urls";
import { getPoetHighlights } from "@/lib/poet-highlights";
import { UniversalSearch } from "@/components/universal-search";
import { PoetCard } from "@/components/poet-card";
import { ListSortSelect, type ListSort } from "@/components/list-sort-select";
import {
  LocalizedEmptyState,
  T,
} from "@/components/i18n/localized";

const PAGE_SIZE = 12;

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function pageUrl(params: { q: string; page: number; sort: ListSort }): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.sort !== "poems_desc") search.set("sort", params.sort);
  if (params.page > 1) search.set("page", String(params.page));
  const query = search.toString();
  return query ? `/poets?${query}` : "/poets";
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const plain = Object.keys(query).every((key) => key === "page");
  const page = plain ? parsePage(query.page) : 1;
  return publicMetadata({
    path: pagePath("/poets", page),
    title: pageTitle(`የአማርኛ ገጣሚዎች እና ግጥሞቻቸው${page > 1 ? ` — ገጽ ${page}` : ""}`),
    description: `የኢትዮጵያ ገጣሚዎች ዝርዝር${page > 1 ? ` (ገጽ ${page})` : ""} በመድብል፦ የእያንዳንዱን ገጣሚ የህይወት ታሪክ እና የአማርኛ ግጥሞች በአንድ ገጽ ያንብቡ።`,
    index: plain,
  });
}

export default async function PoetsPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = param(params.q).trim();
  const rawSort = param(params.sort);
  const page = parsePage(params.page);
  const sort: ListSort = [
    "poems_desc",
    "poems_asc",
    "likes_desc",
    "likes_asc",
    "views_desc",
  ].includes(rawSort ?? "")
    ? (rawSort as ListSort)
    : "poems_desc";
  const { poets, total } = await listPoets({
    sort,
    query: q,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  // A page past the end (an old link, or a list that got shorter) would look
  // like an empty registry.
  if (page > 1 && poets.length === 0) {
    redirect(pageUrl({ q, page: 1, sort }));
  }
  const highlights = await getPoetHighlights(poets.map((poet) => poet.id));
  const isPlainList = Object.keys(params).every((key) => key === "page");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      {isPlainList ? (
        <JsonLd
          data={collectionLd({
            url: absoluteUrl(pagePath("/poets", page)),
            name: "የአማርኛ ገጣሚዎች",
            items: poets.map((poet) => ({
              name: poet.name_am,
              url: absoluteUrl(poetPath(poet.slug)),
            })),
          })}
        />
      ) : null}
      <Breadcrumbs
        items={[{ name: "ገጣሚዎች", href: "/poets", label: <T ns="Poets" k="heading" /> }]}
      />
      <div className="mb-8">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          <T ns="Poets" k="registry" />
        </p>
        <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="Poets" k="heading" />
        </h1>
        <p className="text-sm leading-7 text-muted-foreground">
          <T ns="Poets" k="subheading" />
        </p>
      </div>

      <div className="mb-8 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="min-w-0 flex-1">
          <UniversalSearch
            mode="poets"
            defaultValue={q}
            placeholderKey={{ ns: "Poets", k: "searchPlaceholder" }}
          />
        </div>
        <ListSortSelect
          value={sort}
          options={[
            "poems_desc",
            "poems_asc",
            "likes_desc",
            "likes_asc",
            "views_desc",
          ]}
          heightClassName="h-11"
          compact
        />
      </div>

      {poets.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <h2 className="sr-only"><T ns="SearchPage" k="poets" /></h2>
          {poets.map((poet) => (
            <PoetCard
              key={poet.id}
              poet={{
                slug: poet.slug,
                nameAm: poet.name_am,
                nameEn: poet.name_en,
                poems: Number(poet.poems_count),
                likes: Number(poet.likes_count),
                verified: poet.verified,
              }}
              highlight={highlights.get(poet.id)}
            />
          ))}
        </div>
      ) : (
        <LocalizedEmptyState
          ns="Poets"
          titleKey={q ? "noPoetsTitle" : "noPoetsYet"}
          descKey={q ? "noPoetsDesc" : "noPoetsYetDesc"}
        />
      )}

      <ListPagination
        page={page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
        href={(target) => pageUrl({ q, page: target, sort })}
      />
    </div>
  );
}
