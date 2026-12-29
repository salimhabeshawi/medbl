import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListPagination } from "@/components/list-pagination";
import { T } from "@/components/i18n/localized";
import { listPoemsByLineEnding } from "@/lib/public/data";
import { requireEnding } from "@/lib/public/letters";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { endingPath, pagePath, parsePage } from "@/lib/seo/urls";
import { EndingCard, EndingFrame, nameOf, PAGE_SIZE } from "./view";

type Props = {
  params: Promise<{ letter: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { letter, count } = await requireEnding((await params).letter);
  const page = parsePage((await searchParams).page);
  const suffix = page > 1 ? ` — ገጽ ${page}` : "";
  return publicMetadata({
    path: pagePath(endingPath(letter), page),
    title: pageTitle(`${nameOf(letter)}${suffix}`),
    description: `${nameOf(letter)}${suffix}፦ ከ${count} የአማርኛ ግጥሞች የተገኙ ቤት የሚመቱ ስንኞች በመድብል።`,
    // Excerpts for readers looking for a rhyme; the poems themselves are indexed.
    index: false,
  });
}

export default async function LineEndingPage({ params, searchParams }: Props) {
  const ending = await requireEnding((await params).letter);
  const { letter } = ending;
  const page = parsePage((await searchParams).page);
  const { poems, total } = await listPoemsByLineEnding(letter, PAGE_SIZE, (page - 1) * PAGE_SIZE);
  if (poems.length === 0) notFound();

  return (
    <EndingFrame ending={ending}>
      <h2 className="sr-only"><T ns="SearchPage" k="poems" /></h2>
      <ol className="space-y-3">
        {poems.map((poem) => (
          <li key={poem.id}>
            <EndingCard poem={poem} />
          </li>
        ))}
      </ol>
      <ListPagination
        page={page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
        href={(target) => pagePath(endingPath(letter), target)}
      />
    </EndingFrame>
  );
}
