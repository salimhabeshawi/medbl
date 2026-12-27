import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { AttributionBadge } from "@/components/attribution-badge";
import { BackLink } from "@/components/back-link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { PoemBody } from "@/components/poem-body";
import { PoemCard } from "@/components/poem-card";
import { PoemHeart, PoemReaderProvider, PoemReport } from "@/components/poem-reader";
import { PoemViewCount } from "@/components/poem-view-count";
import { PoemViewTracker } from "@/components/poem-view-tracker";
import { ReadingToolbar } from "@/components/manuscript/reading-toolbar";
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
import { categoryLabel, getPoem, getPoemNeighbours, isFolkPoet } from "@/lib/public/data";
import { poemLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { displayTitle, pageTitle, poemDescription } from "@/lib/seo/text";
import {
  absoluteUrl,
  categoryPath,
  decodeSegment,
  parsePoemNumber,
  poemPath,
  poetPath,
  siteOrigin,
} from "@/lib/seo/urls";

// Stored once and shared by every reader: nothing here may depend on who is
// asking. Changes to a poem drop the stored copy (lib/public/revalidate.ts).
export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

type Params = { params: Promise<{ number: string; slug: string }> };

async function loadPoem(params: Params["params"]) {
  const { number: segment, slug } = await params;
  const number = parsePoemNumber(decodeSegment(segment));
  const poem = number ? await getPoem(number) : null;
  // Only published poems exist here; anything else is an ordinary 404.
  if (!poem) notFound();
  if (decodeSegment(slug) !== poem.slug) permanentRedirect(poemPath(poem));
  return poem;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const poem = await loadPoem(params);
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
  const poem = await loadPoem(params);
  const { poet, category } = poem;
  const { previous, next, sameCategory, samePoet, favoriteCount } =
    await getPoemNeighbours(poem.id);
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
    <article className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <JsonLd
        data={poemLd({
          origin: siteOrigin(),
          url: absoluteUrl(path),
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
      <PoemViewTracker poemId={poem.id} />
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
      <Card className="border border-border bg-card shadow-none">
        <CardHeader className="gap-5 border-b border-border bg-accent/45 px-5 py-5 sm:px-8 sm:py-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              {/* The detail number matches poem cards, scaled up for emphasis. */}
              <p
                className="mb-2 font-bold tabular-nums text-4xl leading-none text-muted-foreground sm:text-5xl"
                aria-label={`#${poem.number}`}
              >
                #{poem.number}
              </p>
              <h1 className="mb-2 text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
                {poem.title}
              </h1>
              {poet ? (
                <p className="text-sm text-secondary">
                  <T ns="Poems" k="submittedBy" />{" "}
                  <Link
                    href={poetPath(poet.slug)}
                    className="font-medium underline underline-offset-4 hover:text-primary"
                  >
                    {poet.name_am}
                  </Link>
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
              className="h-auto min-h-16 w-full min-w-0 justify-start whitespace-normal border-border bg-muted/40 px-2 py-3 text-left hover:border-primary hover:bg-accent focus-visible:border-primary sm:min-h-20 sm:px-5"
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
              className="h-auto min-h-16 w-full min-w-0 justify-end whitespace-normal border-border bg-muted/40 px-2 py-3 text-right hover:border-primary hover:bg-accent focus-visible:border-primary sm:min-h-20 sm:px-5"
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
        <section className="mt-12">
          <h2 className="mb-6 text-2xl font-semibold">
            <T ns="Poems" k="recommendedReads" />
          </h2>
          {sameCategory.length > 0 ? (
            <div className="mb-8">
              <h3 className="mb-4 text-xl font-semibold">
                <LocalizedMoreInCategory
                  nameAm={category?.name_am}
                  nameEn={category?.name_en}
                />
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {sameCategory.map((card) => (
                  <PoemCard key={card.poem.id} {...card} />
                ))}
              </div>
            </div>
          ) : null}
          {samePoet.length > 0 ? (
            <div>
              <h3 className="mb-4 text-xl font-semibold">
                <T ns="Poems" k="moreByPoet" values={{ poet: poetName }} />
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {samePoet.map((card) => (
                  <PoemCard key={card.poem.id} {...card} />
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </article>
    </PoemReaderProvider>
  );
}
