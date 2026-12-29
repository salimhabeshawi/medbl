import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { getPoetPoems, getRelatedPoets, isFolkPoet } from "@/lib/public/data";
import { requirePoet } from "@/lib/public/pages";
import { collectionLd, personLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { displayTitle, poetTitle, quotedList } from "@/lib/seo/text";
import { absoluteUrl, poemPath, poetPath } from "@/lib/seo/urls";
import { PoetView } from "./view";

// Stored once and shared by every reader: nothing here may depend on who is
// asking. Changes to a poem or poet drop the stored copy.
export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const poet = await requirePoet((await params).slug);
  const poems = await getPoetPoems(poet.id);
  const favorites = [...poems]
    .sort((a, b) => (b.poem.viewCount ?? 0) - (a.poem.viewCount ?? 0))
    .slice(0, 3)
    .map(({ poem }) => displayTitle(poem.title, poem.body ?? ""));
  return publicMetadata({
    path: poetPath(poet.slug),
    title: poetTitle(poet.name_am),
    description:
      poet.bio ||
      `${poems.length} ግጥሞች በ${poet.name_am}${favorites.length ? `፦ ${quotedList(favorites)}` : ""}። በመድብል ያንብቡ።`,
    image: `/og/poets/${encodeURIComponent(poet.slug)}`,
    type: "profile",
    // Nothing to read yet: not worth a place in search results.
    index: poems.length > 0,
  });
}

export default async function PoetPage({ params }: Params) {
  const poet = await requirePoet((await params).slug);
  const [poems, related] = await Promise.all([
    getPoetPoems(poet.id),
    getRelatedPoets(poet.id),
  ]);
  const url = absoluteUrl(poetPath(poet.slug));
  const isPerson = !isFolkPoet(poet);

  return (
    <>
      {isPerson ? (
        <JsonLd
          data={personLd({
            url,
            name: poet.name_am,
            alternateName: poet.name_en,
            description: poet.bio,
            birthYear: poet.birth_year,
          })}
        />
      ) : null}
      <JsonLd
        data={collectionLd({
          url,
          name: `${poet.name_am} ግጥሞች`,
          about: isPerson ? `${url}#person` : undefined,
          items: poems.slice(0, 50).map(({ poem }) => ({
            name: displayTitle(poem.title, poem.body ?? ""),
            url: absoluteUrl(poemPath(poem)),
          })),
        })}
      />
      <PoetView poet={poet} poems={poems} related={related} />
    </>
  );
}
