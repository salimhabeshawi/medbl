import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CardGrid } from "@/components/card-grid";
import { PoemCard } from "@/components/poem-card";
import { Blank, PageTitle } from "@/components/skeletonize";
import { VerifiedBadge } from "@/components/verified-badge";
import { Badge } from "@/components/ui/badge";
import { LocalizedEmptyState, T } from "@/components/i18n/localized";
import { formatStoredGcYearDisplay } from "@/lib/calendar";
import { cardOutline, outlineOf } from "@/lib/outline";
import { getPoetPoems, getRelatedPoets, type PublicPoet } from "@/lib/public/data";
import { displayTitle } from "@/lib/seo/text";
import { poetPath } from "@/lib/seo/urls";

/** The poet page, shared by the page and its loading state. */
export function PoetView({
  poet,
  poems,
  related,
}: {
  poet: PublicPoet;
  poems: Awaited<ReturnType<typeof getPoetPoems>>;
  related: Awaited<ReturnType<typeof getRelatedPoets>>;
}) {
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
      <BackLink fallbackHref="/poets"><T ns="Common" k="backToPoets" /></BackLink>
      <Breadcrumbs
        items={[
          { name: "ገጣሚዎች", href: "/poets", label: <T ns="Poets" k="heading" /> },
          { name: poet.name_am, href: poetPath(poet.slug) },
        ]}
      />
      <PageTitle className="mb-1 text-3xl font-bold">
        {poet.name_am}
        {poet.verified ? <VerifiedBadge className="size-[0.85em] align-[-0.1em]" /> : null}
      </PageTitle>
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
        <h2 className="skeleton-keep mb-4 text-2xl font-semibold"><T ns="Common" k="poems" /></h2>
        {poems.length > 0 ? (
          <CardGrid>
            {poems.map((card) => (
              <PoemCard key={card.poem.id} {...card} showFavoriteCount={false} />
            ))}
          </CardGrid>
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
          <h2 className="skeleton-keep mb-4 text-2xl font-semibold"><T ns="Hubs" k="relatedPoets" /></h2>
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

/** Enough cards to fill any screen; a poet can have hundreds. */
const SKELETON_CARDS = 24;

/** The same page with its own lengths and no words. */
export async function PoetSkeleton({ poet }: { poet: PublicPoet }) {
  const [poems, related] = await Promise.all([getPoetPoems(poet.id), getRelatedPoets(poet.id)]);
  return (
    <Blank>
      <PoetView
        poet={outlineOf(poet)}
        poems={poems
          .slice(0, SKELETON_CARDS)
          .map((card) => cardOutline(card, displayTitle(card.poem.title, card.poem.body ?? "")))}
        related={outlineOf(related)}
      />
    </Blank>
  );
}
