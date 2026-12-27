import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { ListPagination } from "@/components/list-pagination";
import { PoetCard } from "@/components/poet-card";
import { T } from "@/components/i18n/localized";
import { getPoetHighlights } from "@/lib/poet-highlights";
import { listPoets } from "@/lib/public/data";
import { LETTER_PAGE_SIZE, requireLetter } from "@/lib/public/letters";
import { collectionLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { absoluteUrl, letterPath, pagePath, parsePage, poetPath } from "@/lib/seo/urls";

type Props = {
  params: Promise<{ letter: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const nameOf = (letter: string) =>
  letter === "#" ? "በሌሎች ፊደላት የሚጀምሩ ገጣሚዎች" : `በ«${letter}» የሚጀምሩ ገጣሚዎች`;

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
  const { poets, total } = await listPoets({
    sort: "letter",
    letter,
    limit: LETTER_PAGE_SIZE,
    offset: (page - 1) * LETTER_PAGE_SIZE,
  });
  if (poets.length === 0) notFound();
  const highlights = await getPoetHighlights(poets.map((poet) => poet.id));
  const heading =
    letter === "#" ? (
      <T ns="Hubs" k="otherLetters" />
    ) : (
      <T ns="Hubs" k="letterPoets" values={{ letter }} />
    );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd
        data={collectionLd({
          url: absoluteUrl(pagePath(path, page)),
          name: nameOf(letter),
          items: poets.map((poet) => ({ name: poet.name_am, url: absoluteUrl(poetPath(poet.slug)) })),
        })}
      />
      <Breadcrumbs
        items={[
          { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
          { name: nameOf(letter), href: path, label: heading },
        ]}
      />
      <h1 className="mb-8 text-3xl font-semibold tracking-tight sm:text-4xl">{heading}</h1>
      <h2 className="sr-only"><T ns="SearchPage" k="poets" /></h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      <ListPagination
        page={page}
        totalPages={Math.ceil(total / LETTER_PAGE_SIZE)}
        href={(target) => pagePath(path, target)}
      />
    </div>
  );
}
