import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { AlphabetIndex } from "@/components/alphabet-index";
import { UniversalSearch } from "@/components/universal-search";
import { PoemCard } from "@/components/poem-card";
import { PoetCard } from "@/components/poet-card";
import { PostPoemAction } from "@/components/post-poem-action";
import {
  LocalizedCategory,
  LocalizedEmptyState,
  T,
} from "@/components/i18n/localized";
import { getPoetHighlights } from "@/lib/poet-highlights";
import { createPublicClient, rowsOrThrow } from "@/lib/public/client";
import {
  getPoemCards,
  listCategories,
  listLetters,
  listLineEndings,
  listPoems,
  toPoemCard,
} from "@/lib/public/data";
import { publicMetadata } from "@/lib/seo/metadata";
import { categoryPath } from "@/lib/seo/urls";

// Stored once and shared by every reader: nothing here may depend on who is
// asking. New and changed poems drop the stored copy (lib/public/revalidate.ts).
export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

export const metadata = publicMetadata({
  path: "/home",
  title: "አማርኛ ግጥሞች — አዳዲስ እና ተወዳጅ ግጥሞች | መድብል",
  description:
    "አዳዲስ እና በጣም የተወደዱ አማርኛ ግጥሞችን ያንብቡ፤ በስንኝ፣ በርዕስ፣ በመደብ ወይም በገጣሚ ስም ይፈልጉ። መድብል (Medbl) የአማርኛ ግጥም እና የገጣሚዎች መድረክ።",
});

type FeaturedPoet = {
  id: string;
  name_am: string;
  name_en: string | null;
  /** Published poems, disputed ones INCLUDED (see get_featured_poets). */
  poem_count: number;
  /** Favourites across ALL of the poet's poems, disputed ones included. */
  favorite_count: number;
};

// How many most-favorited poems the home page's "Featured poems" section shows.
// get_featured_poems() also excludes disputed poems (see AGENTS.md), so fewer
// rows can come back when a favorite has been disputed.
const FEATURED_POEMS_LIMIT = 5;

async function getFeaturedPoets() {
  const client = createPublicClient();
  const poets = rowsOrThrow<FeaturedPoet>(
    await client.rpc("get_featured_poets", { p_limit: 5 }),
  );
  if (poets.length === 0) return [];
  const slugs = new Map(
    rowsOrThrow<{ id: string; slug: string }>(
      await client.from("poets").select("id, slug").in("id", poets.map(({ id }) => id)),
    ).map(({ id, slug }) => [id, slug]),
  );
  return poets.flatMap((poet) => {
    const slug = slugs.get(poet.id);
    return slug ? [{ ...poet, slug }] : [];
  });
}

async function getFeaturedPoems() {
  const rows = rowsOrThrow<{ id: string }>(
    await createPublicClient().rpc("get_featured_poems", { p_limit: FEATURED_POEMS_LIMIT }),
  );
  return getPoemCards(rows.map(({ id }) => id));
}

export default async function Home() {
  const [{ poems: recentPoems }, featuredPoets, featuredPoems, categories, letters, endings] = await Promise.all([
    listPoems({ limit: 6 }),
    getFeaturedPoets(),
    getFeaturedPoems(),
    listCategories(),
    listLetters(),
    listLineEndings(),
  ]);
  const poetHighlights = await getPoetHighlights(featuredPoets.map(({ id }) => id));

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <section className="-mx-4 mb-12 border-y border-border bg-accent px-4 py-8 text-center sm:mx-0 sm:rounded-lg sm:border">
        <h1 className="mb-2 text-2xl font-semibold tracking-normal text-foreground">
          <T ns="Home" k="heroTitle" />
        </h1>
        <p className="mx-auto max-w-2xl text-sm leading-6 text-secondary">
          <T ns="Home" k="heroSubtitle" />
        </p>
        <div className="mx-auto mt-6 max-w-2xl text-left">
          <UniversalSearch categories={categories} />
          <div className="mt-4 flex justify-center">
            <PostPoemAction />
          </div>
        </div>
      </section>

      <section className="mb-12" aria-labelledby="alphabet-title">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="alphabet-title" className="text-2xl font-semibold">
            <T ns="Home" k="discoverByAlphabet" />
          </h2>
          <Link href="/browse" className="shrink-0 text-sm underline">
            <T ns="Home" k="fullIndex" />
          </Link>
        </div>
        <AlphabetIndex poems={letters.poems} poets={letters.poets} endings={endings} />
      </section>

      <section className="mb-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-2xl font-semibold"><T ns="Home" k="recentPoems" /></h2>
          <Link href="/poems" className="text-sm underline">
            <T ns="Home" k="browsePoems" />
          </Link>
        </div>
        {recentPoems.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentPoems.map((poem) => (
              <PoemCard key={poem.id} {...toPoemCard(poem)} />
            ))}
          </div>
        ) : (
          <LocalizedEmptyState
            ns="Home"
            titleKey="noPoemsTitle"
            descKey="noPoemsDesc"
          />
        )}
      </section>

      <section className="mb-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-2xl font-semibold"><T ns="Home" k="featuredPoems" /></h2>
          <Link href="/poems" className="text-sm underline">
            <T ns="Home" k="browsePoems" />
          </Link>
        </div>
        {featuredPoems.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredPoems.map((card) => (
              <PoemCard key={card.poem.id} {...card} />
            ))}
          </div>
        ) : (
          <LocalizedEmptyState
            ns="Home"
            titleKey="noPoemsTitle"
            descKey="noPoemsDesc"
          />
        )}
      </section>

      <section className="mb-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-2xl font-semibold">
            <T ns="Home" k="discoverByCategory" />
          </h2>
          <Link href="/categories" className="text-sm underline">
            <T ns="Hubs" k="allCategories" />
          </Link>
        </div>
        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {categories.map((category) => (
              <Link key={category.id} href={categoryPath(category.slug)}>
                <Badge
                  variant="outline"
                  className="h-auto cursor-pointer rounded-lg px-4 py-2 text-sm hover:bg-accent"
                >
                  <LocalizedCategory
                    nameAm={category.name_am}
                    nameEn={category.name_en}
                  />
                </Badge>
              </Link>
            ))}
          </div>
        ) : (
          <LocalizedEmptyState
            ns="Home"
            titleKey="noCategoriesTitle"
            descKey="noCategoriesDesc"
          />
        )}
      </section>

      <section className="mb-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-2xl font-semibold"><T ns="Home" k="featuredPoets" /></h2>
          <Link href="/poets" className="text-sm underline">
            <T ns="Home" k="viewAllPoets" />
          </Link>
        </div>
        {featuredPoets.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredPoets.map((poet) => (
              <PoetCard
                key={poet.id}
                poet={{
                  slug: poet.slug,
                  nameAm: poet.name_am,
                  nameEn: poet.name_en,
                  poems: Number(poet.poem_count),
                  likes: Number(poet.favorite_count),
                }}
                highlight={poetHighlights.get(poet.id)}
              />
            ))}
          </div>
        ) : (
          <LocalizedEmptyState
            ns="Poets"
            titleKey="noPoetsTitle"
            descKey="noPoetsDesc"
          />
        )}
      </section>
    </div>
  );
}
