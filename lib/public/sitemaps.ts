import "server-only";
import { publishedArticles } from "@/lib/content/articles";
import { getSitemapEntries, listLetters, listPoems } from "@/lib/public/data";
import { absoluteUrl, categoryPath, letterPath, poemPath, poetPath } from "@/lib/seo/urls";
import {
  SITEMAP_PAGE_SIZE,
  sitemapPageCount,
  type SitemapEntry,
  type SitemapKind,
} from "@/lib/seo/xml";

/** Pages that are not poems, poets, or categories. A date is given only when it is real. */
async function pageEntries(): Promise<SitemapEntry[]> {
  const [{ poems }, letters] = await Promise.all([listPoems({ limit: 1 }), listLetters()]);
  const newest = poems[0]?.created_at ?? null;
  const lists = ["/home", "/poems", "/poets", "/categories", "/browse", "/browse/most-viewed", "/browse/most-loved"];
  return [
    { loc: absoluteUrl("/") },
    ...lists.map((path) => ({ loc: absoluteUrl(path), lastmod: newest })),
    ...(["poems", "poets"] as const).flatMap((kind) =>
      letters[kind].map(({ letter }) => ({ loc: absoluteUrl(letterPath(kind, letter)) })),
    ),
    ...publishedArticles().map(({ slug }) => ({ loc: absoluteUrl(`/learn/${slug}`) })),
    { loc: absoluteUrl("/terms") },
    { loc: absoluteUrl("/privacy") },
  ];
}

export async function sitemapEntriesFor(kind: SitemapKind, page: number): Promise<SitemapEntry[]> {
  if (kind === "pages") return page === 1 ? pageEntries() : [];
  const { items } = await getSitemapEntries(kind, page, SITEMAP_PAGE_SIZE);
  return items.map(({ number, slug, updated_at }) => ({
    loc: absoluteUrl(
      kind === "poems"
        ? poemPath({ number: number!, slug })
        : kind === "poets"
          ? poetPath(slug)
          : categoryPath(slug),
    ),
    lastmod: updated_at,
  }));
}

export async function sitemapFiles(): Promise<SitemapEntry[]> {
  const kinds = ["poems", "poets", "categories"] as const;
  const totals = await Promise.all(
    kinds.map(async (kind) => (await getSitemapEntries(kind, 1, 1)).total),
  );
  return [
    { loc: absoluteUrl("/sitemaps/pages-1.xml") },
    ...kinds.flatMap((kind, index) =>
      Array.from({ length: sitemapPageCount(totals[index]) }, (_, page) => ({
        loc: absoluteUrl(`/sitemaps/${kind}-${page + 1}.xml`),
      })),
    ),
  ];
}

export const xmlResponse = (body: string, type = "application/xml") =>
  new Response(body, {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=86400",
    },
  });
