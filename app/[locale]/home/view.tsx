import { AlphabetIndex } from "@/components/alphabet-index";
import { CardGrid } from "@/components/card-grid";
import { LinkChips } from "@/components/link-chips";
import { PageSection, PageShell } from "@/components/page-shell";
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
    <PageShell>
      <section className="skeleton-keep -mx-4 -mt-8 border-b border-border bg-accent px-4 py-10 text-center sm:mx-0 sm:mt-0 sm:rounded-xl sm:border sm:px-8 sm:py-14">
        <PageTitle className="mb-3 text-3xl leading-tight font-semibold tracking-tight text-foreground sm:text-4xl">
          <T ns="Home" k="heroTitle" />
        </PageTitle>
        <p className="mx-auto max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
          <T ns="Home" k="heroSubtitle" />
        </p>
        <div className="mx-auto mt-6 max-w-2xl text-left">
          <UniversalSearch categories={categories} />
          <div className="mt-4 flex justify-center">
            <PostPoemAction />
          </div>
        </div>
      </section>

      <PageSection
        title={<T ns="Home" k="recentPoems" />}
        href="/poems"
        linkLabel={<T ns="Home" k="browsePoems" />}
      >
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
      </PageSection>

      <PageSection
        title={<T ns="Home" k="featuredPoems" />}
        href="/poems"
        linkLabel={<T ns="Home" k="browsePoems" />}
      >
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
      </PageSection>

      <PageSection
        title={<T ns="Home" k="discoverByAlphabet" />}
        titleId="alphabet-title"
        href="/browse"
        linkLabel={<T ns="Home" k="fullIndex" />}
      >
        <AlphabetIndex poems={letters.poems} poets={letters.poets} endings={endings} />
      </PageSection>

      <PageSection
        id="categories"
        className="scroll-mt-24"
        title={<T ns="Home" k="discoverByCategory" />}
      >
        {categories.length > 0 ? (
          <LinkChips
            items={categories.map((category) => ({
              href: categoryPath(category.slug),
              label: <LocalizedCategory nameAm={category.name_am} nameEn={category.name_en} />,
            }))}
          />
        ) : (
          <LocalizedEmptyState
            ns="Home"
            titleKey="noCategoriesTitle"
            descKey="noCategoriesDesc"
          />
        )}
      </PageSection>

      <PageSection
        title={<T ns="Home" k="featuredPoets" />}
        href="/poets"
        linkLabel={<T ns="Home" k="viewAllPoets" />}
      >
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
      </PageSection>
    </PageShell>
  );
}
