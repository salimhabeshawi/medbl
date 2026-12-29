import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CardGrid } from "@/components/card-grid";
import { JsonLd } from "@/components/json-ld";
import { listedPoetCards } from "@/components/listed-poet-cards";
import { ListPagination } from "@/components/list-pagination";
import { LETTER_PAGE_SIZE, requireLetter } from "@/lib/public/letters";
import { collectionLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { absoluteUrl, letterPath, pagePath, parsePage, poetPath } from "@/lib/seo/urls";
import { listLetterPoets, nameOf, PoetLetterFrame } from "./view";

type Props = {
  params: Promise<{ letter: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { letter, count } = await requireLetter("poets", (await params).letter);
  const query = await searchParams;
  const page = parsePage(query.page);
  const suffix = page > 1 ? ` — ገጽ ${page}` : "";
  return publicMetadata({
    path: pagePath(letterPath("poets", letter), page),
    title: pageTitle(`${nameOf(letter)}${suffix}`),
    description: `${nameOf(letter)}${suffix}፦ ${count} የአማርኛ ገጣሚዎች በፊደል ተራ፣ ከግጥሞቻቸው እና ከህይወት ታሪካቸው ጋር በመድብል።`,
    index: Object.keys(query).every((key) => key === "page"),
  });
}

export default async function PoetLetterPage({ params, searchParams }: Props) {
  const { letter } = await requireLetter("poets", (await params).letter);
  const page = parsePage((await searchParams).page);
  const path = letterPath("poets", letter);
  const { poets, total } = await listLetterPoets(letter, page);
  if (poets.length === 0) notFound();

  return (
    <PoetLetterFrame letter={letter}>
      <JsonLd
        data={collectionLd({
          url: absoluteUrl(pagePath(path, page)),
          name: nameOf(letter),
          items: poets.map((poet) => ({ name: poet.name_am, url: absoluteUrl(poetPath(poet.slug)) })),
        })}
      />
      <CardGrid title="poets">{await listedPoetCards(poets)}</CardGrid>
      <ListPagination
        page={page}
        totalPages={Math.ceil(total / LETTER_PAGE_SIZE)}
        href={(target) => pagePath(path, target)}
      />
    </PoetLetterFrame>
  );
}
