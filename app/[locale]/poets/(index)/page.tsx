import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CardGrid } from "@/components/card-grid";
import { JsonLd } from "@/components/json-ld";
import { ListPagination } from "@/components/list-pagination";
import { listPoets } from "@/lib/public/data";
import { collectionLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { absoluteUrl, pagePath, parsePage, poetPath } from "@/lib/seo/urls";
import { listedPoetCards } from "@/components/listed-poet-cards";
import { POET_SORTS } from "@/lib/list-sorts";
import type { ListSort } from "@/components/list-sort-select";
import { LocalizedEmptyState } from "@/components/i18n/localized";
import { PAGE_SIZE, PoetsFrame } from "./view";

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
  const sort = POET_SORTS.find((option) => option === rawSort) ?? POET_SORTS[0];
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
  const isPlainList = Object.keys(params).every((key) => key === "page");

  return (
    <PoetsFrame>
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
      {poets.length > 0 ? (
        <CardGrid title="poets">{await listedPoetCards(poets)}</CardGrid>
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
    </PoetsFrame>
  );
}
