import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { AlphabetIndex } from "@/components/alphabet-index";
import { CardGrid } from "@/components/card-grid";
import { UniversalSearch } from "@/components/universal-search";
import { PoemCard } from "@/components/poem-card";
import { PoetCard } from "@/components/poet-card";
import { PostPoemAction } from "@/components/post-poem-action";
import { PageTitle } from "@/components/skeletonize";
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
import { displayTitle } from "@/lib/seo/text";
import { categoryPath } from "@/lib/seo/urls";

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
  const details = new Map(
    rowsOrThrow<{ id: string; slug: string; verified: boolean }>(
      await client.from("poets").select("id, slug, verified").in("id", poets.map(({ id }) => id)),
    ).map(({ id, slug, verified }) => [id, { slug, verified }]),
  );
  return poets.flatMap((poet) => {
    const detail = details.get(poet.id);
    return detail ? [{ ...poet, ...detail }] : [];
  });
}

async function getFeaturedPoems() {
  const rows = rowsOrThrow<{ id: string }>(
    await createPublicClient().rpc("get_featured_poems", { p_limit: FEATURED_POEMS_LIMIT }),
  );
  return getPoemCards(rows.map(({ id }) => id));
}

/** Everything /home shows. The page and its loading state read the same stored answers. */
export async function loadHome() {
  const [{ poems }, poets, featuredPoems, categories, letters, endings] = await Promise.all([
    listPoems({ limit: 6 }),
    getFeaturedPoets(),
    getFeaturedPoems(),
    listCategories(),
    listLetters(),
    listLineEndings(),
  ]);
  const highlights = await getPoetHighlights(poets.map(({ id }) => id));
  const titled = <C extends { poem: { title: string; body?: string } }>(card: C): C => ({
    ...card,
    poem: { ...card.poem, title: displayTitle(card.poem.title, card.poem.body ?? "") },
  });
  return {
    recentPoems: poems.map(toPoemCard).map(titled),
    featuredPoems: featuredPoems.map(titled),
    featuredPoets: poets.map((poet) => ({
      poet: {
        slug: poet.slug,
        nameAm: poet.name_am,
        nameEn: poet.name_en,
        poems: Number(poet.poem_count),
        likes: Number(poet.favorite_count),
        verified: poet.verified,
      },
      highlight: highlights.get(poet.id),
    })),
    categories,
    letters,
    endings,
  };
}

export type HomeData = Awaited<ReturnType<typeof loadHome>>;

export function HomeView({
  recentPoems,
  featuredPoets,
  featuredPoems,
  categories,
  letters,
  endings,
}: HomeData) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <section className="skeleton-keep -mx-4 mb-12 border-y border-border bg-accent px-4 py-8 text-center sm:mx-0 sm:rounded-lg sm:border">
        <PageTitle className="mb-2 text-2xl font-semibold tracking-normal text-foreground">
          <T ns="Home" k="heroTitle" />
        </PageTitle>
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

      <section className="mb-12">
        <div className="skeleton-keep mb-4 flex items-baseline justify-between">
          <h2 className="text-2xl font-semibold"><T ns="Home" k="recentPoems" /></h2>
          <Link href="/poems" className="text-sm underline">
            <T ns="Home" k="browsePoems" />
          </Link>
        </div>
        {recentPoems.length > 0 ? (
          <CardGrid>
            {recentPoems.map((poem) => (
              <PoemCard key={poem.poem.id} {...poem} />
            ))}
          </CardGrid>
        ) : (
          <LocalizedEmptyState
            ns="Home"
            titleKey="noPoemsTitle"
            descKey="noPoemsDesc"
          />
        )}
      </section>

      <section className="mb-12">
        <div className="skeleton-keep mb-4 flex items-baseline justify-between">
          <h2 className="text-2xl font-semibold"><T ns="Home" k="featuredPoems" /></h2>
          <Link href="/poems" className="text-sm underline">
            <T ns="Home" k="browsePoems" />
          </Link>
        </div>
        {featuredPoems.length > 0 ? (
          <CardGrid>
            {featuredPoems.map((card) => (
              <PoemCard key={card.poem.id} {...card} />
            ))}
          </CardGrid>
        ) : (
          <LocalizedEmptyState
            ns="Home"
            titleKey="noPoemsTitle"
            descKey="noPoemsDesc"
          />
        )}
      </section>

      <section className="mb-12" aria-labelledby="alphabet-title">
        <div className="skeleton-keep mb-4 flex items-baseline justify-between gap-4">
          <h2 id="alphabet-title" className="text-2xl font-semibold">
            <T ns="Home" k="discoverByAlphabet" />
          </h2>
          <Link href="/browse" className="shrink-0 text-sm underline">
            <T ns="Home" k="fullIndex" />
          </Link>
        </div>
        <AlphabetIndex poems={letters.poems} poets={letters.poets} endings={endings} />
      </section>

      <section id="categories" className="mb-12 scroll-mt-24">
        <h2 className="skeleton-keep mb-4 text-2xl font-semibold">
          <T ns="Home" k="discoverByCategory" />
        </h2>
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
        <div className="skeleton-keep mb-4 flex items-baseline justify-between">
          <h2 className="text-2xl font-semibold"><T ns="Home" k="featuredPoets" /></h2>
          <Link href="/poets" className="text-sm underline">
            <T ns="Home" k="viewAllPoets" />
          </Link>
        </div>
        {featuredPoets.length > 0 ? (
          <CardGrid>
            {featuredPoets.map(({ poet, highlight }) => (
              <PoetCard key={poet.slug} poet={poet} highlight={highlight} />
            ))}
          </CardGrid>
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
