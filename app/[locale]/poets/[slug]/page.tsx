import type { Metadata } from "next";
import Link from "next/link";
import { PoemCard } from "@/components/poem-card";
import { BackLink } from "@/components/back-link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { Badge } from "@/components/ui/badge";
import { LocalizedEmptyState, T } from "@/components/i18n/localized";
import { formatStoredGcYearDisplay } from "@/lib/calendar";
import { getPoetPoems, getRelatedPoets, isFolkPoet } from "@/lib/public/data";
import { requirePoet } from "@/lib/public/pages";
import { collectionLd, personLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { displayTitle, poetTitle, quotedList } from "@/lib/seo/text";
import { absoluteUrl, poemPath, poetPath } from "@/lib/seo/urls";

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

  let years: string | null = null;
  if (poet.birth_year && poet.death_year) {
    years = `${formatStoredGcYearDisplay(poet.birth_year)} – ${formatStoredGcYearDisplay(poet.death_year)}`;
  } else if (poet.birth_year) {
    years = `${formatStoredGcYearDisplay(poet.birth_year)}`;
  } else if (poet.death_year) {
    years = `? – ${formatStoredGcYearDisplay(poet.death_year)}`;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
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
      <BackLink fallbackHref="/poets"><T ns="Common" k="backToPoets" /></BackLink>
      <Breadcrumbs
        items={[
          { name: "ገጣሚዎች", href: "/poets", label: <T ns="Poets" k="heading" /> },
          { name: poet.name_am, href: poetPath(poet.slug) },
        ]}
      />
      <h1 className="mb-1 text-3xl font-bold">{poet.name_am}</h1>
      {poet.name_en ? (
        <p className="text-muted-foreground">{poet.name_en}</p>
      ) : null}
      {years ? (
        <p className="mt-1 text-sm text-muted-foreground">{years}</p>
      ) : null}
      <p className="mt-1 text-sm text-muted-foreground">
        <T ns="Poets" k="poemCount" values={{ count: poems.length }} />
      </p>

      {poet.bio ? (
        <p className="mt-6 whitespace-pre-line leading-7 text-muted-foreground">
          {poet.bio}
        </p>
      ) : null}

      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-semibold"><T ns="Common" k="poems" /></h2>
        {poems.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {poems.map((card) => (
              <PoemCard key={card.poem.id} {...card} showFavoriteCount={false} />
            ))}
          </div>
        ) : (
          <LocalizedEmptyState
            ns="Poets"
            titleKey="noPublishedPoems"
            descKey="noPublishedPoemsDesc"
          />
        )}
      </section>

      {related.length > 0 ? (
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-semibold"><T ns="Hubs" k="relatedPoets" /></h2>
          <ul className="flex flex-wrap gap-3">
            {related.map((item) => (
              <li key={item.id}>
                <Badge asChild variant="outline" className="h-auto rounded-lg px-4 py-2 text-sm hover:bg-accent">
                  <Link href={poetPath(item.slug)}>{item.name_am}</Link>
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
