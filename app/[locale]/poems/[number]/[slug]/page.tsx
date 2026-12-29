import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { getPoemNeighbours, isFolkPoet } from "@/lib/public/data";
import { poemLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle, poemDescription } from "@/lib/seo/text";
import { absoluteUrl, poemPath, poetPath, siteOrigin } from "@/lib/seo/urls";
import { PoemView, requirePoem } from "./view";

// Stored once and shared by every reader: nothing here may depend on who is
// asking. Changes to a poem drop the stored copy (lib/public/revalidate.ts).
export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

type Params = { params: Promise<{ number: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const poem = await requirePoem(params);
  const poet = poem.poet?.name_am;
  return publicMetadata({
    path: poemPath(poem),
    canonicalPath: poem.canonical ? poemPath(poem.canonical) : undefined,
    title: pageTitle(poem.title, poet),
    description: poemDescription(poem.body, poet),
    image: `/og/poems/${poem.number}?v=${Date.parse(poem.updatedAt)}`,
    type: "article",
  });
}

export default async function PoemPage({ params }: Params) {
  const poem = await requirePoem(params);
  const { poet, category } = poem;

  return (
    <>
      <JsonLd
        data={poemLd({
          origin: siteOrigin(),
          url: absoluteUrl(poemPath(poem)),
          title: poem.title,
          body: poem.body,
          author:
            poet && !isFolkPoet(poet)
              ? { name: poet.name_am, url: absoluteUrl(poetPath(poet.slug)) }
              : null,
          publishedAt: poem.createdAt,
          updatedAt: poem.updatedAt,
          keywords: [category?.name_am, category?.name_en].filter(
            (name): name is string => Boolean(name),
          ),
          image: absoluteUrl(`/og/poems/${poem.number}`),
        })}
      />
      <PoemView poem={poem} neighbours={await getPoemNeighbours(poem.id)} />
    </>
  );
}
