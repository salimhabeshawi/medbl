import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { AttributionBadge } from "@/components/attribution-badge";
import { BackLink } from "@/components/back-link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CardGrid } from "@/components/card-grid";
import { PageSection, PageShell } from "@/components/page-shell";
import { PoemBody } from "@/components/poem-body";
import { PoemCard } from "@/components/poem-card";
import { PoemHeart, PoemReaderProvider, PoemReport } from "@/components/poem-reader";
import { PoemStaffMenu } from "@/components/poem-staff-menu";
import { PoemViewCount } from "@/components/poem-view-count";
import { PoemViewTracker } from "@/components/poem-view-tracker";
import { ReadingToolbar } from "@/components/manuscript/reading-toolbar";
import { Blank, NotWhileLoading, PageTitle } from "@/components/skeletonize";
import { VerifiedBadge } from "@/components/verified-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  LocalizedCategory,
  LocalizedDate,
  LocalizedMoreInCategory,
  T,
} from "@/components/i18n/localized";
import { cardOutline, outlineOf } from "@/lib/outline";
import { categoryLabel, getPoem, getPoemNeighbours, type PublicPoem } from "@/lib/public/data";
import { displayTitle } from "@/lib/seo/text";
import { categoryPath, decodeSegment, parsePoemNumber, poemPath, poetPath } from "@/lib/seo/urls";

export async function requirePoem(params: Promise<{ number: string; slug: string }>): Promise<PublicPoem> {
  const { number: segment, slug } = await params;
  const number = parsePoemNumber(decodeSegment(segment));
  const poem = number ? await getPoem(number) : null;
  // Only published poems exist here; anything else is an ordinary 404.
  if (!poem) notFound();
  if (decodeSegment(slug) !== poem.slug) permanentRedirect(poemPath(poem));
  return poem;
}

type Neighbours = Awaited<ReturnType<typeof getPoemNeighbours>>;

/** The poem page, shared by the page and its loading state. */
export function PoemView({ poem, neighbours }: { poem: PublicPoem; neighbours: Neighbours }) {
  const { poet, category } = poem;
  const { previous, next, sameCategory, samePoet, favoriteCount } = neighbours;
  const path = poemPath(poem);
  const poetName = poet?.name_am ?? "";
  const shared = {
    poemId: poem.id,
    poemNumber: poem.number,
    poemSlug: poem.slug,
    title: poem.title,
    body: poem.body,
    poetNameAm: poetName,
  };

  return (
    <PoemReaderProvider poemId={poem.id}>
    <PageShell width="page" as="article">
      <NotWhileLoading>
        <PoemViewTracker poemId={poem.id} />
      </NotWhileLoading>
      <BackLink fallbackHref="/poems"><T ns="Common" k="back" /></BackLink>
      <Breadcrumbs
        items={[
          { name: "ግጥሞች", href: "/poems", label: <T ns="Poems" k="heading" /> },
          ...(category
            ? [
                {
                  name: categoryLabel(category),
                  href: categoryPath(category.slug),
                  label: (
                    <LocalizedCategory nameAm={category.name_am} nameEn={category.name_en} />
                  ),
                },
              ]
            : []),
          { name: poem.title, href: path },
        ]}
      />
      <Card className="gap-0 border border-border bg-card py-0 shadow-none ring-0">
        <CardHeader className="gap-5 border-b border-border bg-accent/45 px-5 py-5 sm:px-8 sm:py-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              {/* The detail number matches poem cards, scaled up for emphasis. */}
              <p
                className="mb-3 text-2xl leading-none font-semibold text-muted-foreground tabular-nums sm:text-3xl"
                aria-label={`#${poem.number}`}
              >
                #{poem.number}
              </p>
              <PageTitle className="mb-3 text-3xl leading-tight font-semibold tracking-tight break-words text-foreground sm:text-4xl">
                {poem.title}
              </PageTitle>
              {poet ? (
                <p className="text-sm text-secondary">
                  <T ns="Poems" k="submittedBy" />{" "}
                  <Link
                    href={poetPath(poet.slug)}
                    className="font-medium underline underline-offset-4 hover:text-primary"
                  >
                    {poet.name_am}
                  </Link>
                  {poet.verified ? <VerifiedBadge /> : null}
                </p>
              ) : null}
              <p className="mt-2 text-xs text-muted-foreground">
                <T ns="Poems" k="publishedOn" />: <LocalizedDate iso={poem.createdAt} />
              </p>
            </div>
            <div className="flex items-center gap-2">
              <PoemViewCount viewCount={poem.viewCount} />
              <PoemHeart {...shared} favoriteCount={favoriteCount} />
            </div>
          </div>

          <PoemStaffMenu poemId={poem.id} />

          <div className="flex flex-wrap gap-2">
            <AttributionBadge status={poem.attributionStatus} />
            {category ? (
              <Badge asChild variant="outline">
                <Link href={categoryPath(category.slug)}>
                  <LocalizedCategory
                    nameAm={category.name_am}
                    nameEn={category.name_en}
                  />
                </Link>
              </Badge>
            ) : null}
            {poem.tags.map((tag) => (
              <Badge key={tag} asChild variant="outline">
                <Link href={`/poems?tag=${encodeURIComponent(tag)}`} rel="nofollow">
                  #{tag}
                </Link>
              </Badge>
            ))}
          </div>
          {poem.attributionStatus === "disputed" ? (
            <p className="text-xs text-destructive">
              <T ns="Poems" k="disputedNotice" />
            </p>
          ) : null}
        </CardHeader>

        <CardContent className="px-5 py-6 sm:px-8 sm:py-8">
          <PoemBody body={poem.body} />

          <Separator className="my-8" />

          {poem.source ? (
            <p className="text-xs text-muted-foreground">
              <T ns="Poems" k="source" />: {poem.source}
            </p>
          ) : null}

          <div className="mt-4">
            <PoemReport
              poemId={poem.id}
              loginHref={`/login?next=${encodeURIComponent(path)}`}
            />
          </div>
        </CardContent>
      </Card>

      <ReadingToolbar
        {...shared}
        attributionStatus={poem.attributionStatus}
        initialFavorited={false}
        initialFavoriteCount={favoriteCount}
        canFavorite={false}
        showFavorite={false}
      />

      {previous || next ? (
        <nav
          aria-label="Adjacent poems"
          className="mt-6 grid grid-cols-2 gap-3 py-2 sm:mt-8"
        >
          {previous ? (
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-auto min-h-16 w-full min-w-0 justify-start whitespace-normal border-border bg-card px-3 py-3 text-left hover:border-primary hover:bg-accent focus-visible:border-primary sm:min-h-20 sm:px-5"
            >
              <Link href={poemPath(previous)}>
                <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <ChevronLeft
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <T ns="Common" k="previous" />
                  </span>
                  <span className="line-clamp-2 w-full text-sm font-semibold text-foreground sm:text-base">
                    #{previous.number} · {displayTitle(previous.title, previous.body ?? "")}
                  </span>
                </span>
              </Link>
            </Button>
          ) : null}
          {next ? (
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-auto min-h-16 w-full min-w-0 justify-end whitespace-normal border-border bg-card px-3 py-3 text-right hover:border-primary hover:bg-accent focus-visible:border-primary sm:min-h-20 sm:px-5"
            >
              <Link href={poemPath(next)}>
                <span className="flex min-w-0 flex-1 flex-col items-end gap-1">
                  <span className="flex items-center justify-end gap-1 text-xs font-medium text-muted-foreground">
                    <T ns="Common" k="next" />
                    <ChevronRight
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="line-clamp-2 w-full text-sm font-semibold text-foreground sm:text-base">
                    #{next.number} · {displayTitle(next.title, next.body ?? "")}
                  </span>
                </span>
              </Link>
            </Button>
          ) : null}
        </nav>
      ) : null}

      {sameCategory.length > 0 || samePoet.length > 0 ? (
        <PageSection title={<T ns="Poems" k="recommendedReads" />}>
          {sameCategory.length > 0 ? (
            <div className="mb-8">
              <h3 className="mb-4 text-base font-semibold sm:text-lg">
                <LocalizedMoreInCategory
                  nameAm={category?.name_am}
                  nameEn={category?.name_en}
                />
              </h3>
              <CardGrid>
                {sameCategory.map((card) => (
                  <PoemCard key={card.poem.id} {...card} />
                ))}
              </CardGrid>
            </div>
          ) : null}
          {samePoet.length > 0 ? (
            <div>
              <h3 className="mb-4 text-base font-semibold sm:text-lg">
                <T ns="Poems" k="moreByPoet" values={{ poet: poetName }} />
              </h3>
              <CardGrid>
                {samePoet.map((card) => (
                  <PoemCard key={card.poem.id} {...card} />
                ))}
              </CardGrid>
            </div>
          ) : null}
        </PageSection>
      ) : null}
    </PageShell>
    </PoemReaderProvider>
  );
}

/** The same page with its own lengths and no words. */
export async function PoemSkeleton({ poem }: { poem: PublicPoem }) {
  const neighbours = await getPoemNeighbours(poem.id);
  const link = (card: Neighbours["next"]) =>
    card && cardOutline({ poem: card }, displayTitle(card.title, card.body ?? "")).poem;
  const outlined = (card: Neighbours["samePoet"][number]) =>
    cardOutline(card, displayTitle(card.poem.title, card.poem.body ?? ""));
  return (
    <Blank>
      <PoemView
        poem={outlineOf(poem)}
        neighbours={{
          ...neighbours,
          previous: link(neighbours.previous),
          next: link(neighbours.next),
          sameCategory: neighbours.sameCategory.map(outlined),
          samePoet: neighbours.samePoet.map(outlined),
        }}
      />
    </Blank>
  );
}
