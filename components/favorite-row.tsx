"use client";

import { useState } from "react";
import Link from "next/link";
import { FavoriteToggle } from "./favorite-toggle";
import { PoemViewCount } from "./poem-view-count";
import { AttributionBadge } from "./attribution-badge";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useLocale, useTranslations } from "next-intl";
import { LinkPending } from "@/components/link-pending";
import { displayTitle } from "@/lib/seo/text";
import { poemPath } from "@/lib/seo/urls";

export function FavoriteRow({
  poem,
  poet,
  favoriteCount = 0,
  viewCount = 0,
}: {
  poem: {
    id: string;
    title: string;
    body: string;
    category: string | null;
    categoryAm?: string | null;
    categoryEn?: string | null;
    tags: string[] | null;
    poem_number: number;
    slug: string;
    attribution_status?: string;
  };
  poet: { name_am: string; name_en: string } | null;
  favoriteCount?: number;
  viewCount?: number;
}) {
  const [hidden, setHidden] = useState(false);
  const locale = useLocale();
  const tPoems = useTranslations("Poems");
  const categoryLabel =
    poem.categoryAm || poem.categoryEn
      ? locale === "am"
        ? poem.categoryAm || poem.categoryEn
        : poem.categoryEn || poem.categoryAm
      : poem.category;

  const title = displayTitle(poem.title, poem.body);

  if (hidden) return null;

  return (
    <Card className="content-card relative border border-border shadow-none ring-0">
      <Link href={poemPath({ number: poem.poem_number, slug: poem.slug })} className="absolute inset-0 z-0 rounded-xl" aria-label={`${tPoems("openPoem")}: ${title}`}><LinkPending /></Link>
      <CardHeader className="gap-2">
        {/* Poem number top-left, view/favorite stats top-right; the title gets
            its own full-width line below, so long titles never wrap because of
            the stats. */}
        <div className="pointer-events-none relative z-10 flex items-center justify-between gap-2">
          <span className="font-bold tabular-nums text-base text-muted-foreground">
            #{poem.poem_number}
          </span>
          <div className="pointer-events-auto flex items-center gap-2">
            <PoemViewCount viewCount={viewCount} />
            <FavoriteToggle poemId={poem.id} initialFavorited={true} initialFavoriteCount={favoriteCount} onUnfavorited={() => setHidden(true)} />
          </div>
        </div>
        <CardTitle className="relative z-10 font-sans text-base pointer-events-none">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="relative z-10 pointer-events-none space-y-3">
        <div className="min-w-0">
        {poet ? (
          <p className="mb-3 text-sm text-secondary">{tPoems("by")} {poet.name_am ?? poet.name_en}</p>
        ) : null}
        {(() => {
          const lines = poem.body.trimEnd().split(/\r?\n/);
          const preview = lines.slice(0, 4).join("\n").trim();
          const hasMore = lines.length > 4;
          return (
            <p
              className={
                hasMore
                  ? "poem-preview-fade whitespace-pre-line text-sm leading-6 text-muted-foreground"
                  : "whitespace-pre-line text-sm leading-6 text-muted-foreground"
              }
            >
              {preview}
            </p>
          );
        })()}
        <div className="mt-3 flex flex-wrap gap-2">
          <AttributionBadge status={poem.attribution_status} />
          {categoryLabel ? <Badge variant="outline">{categoryLabel}</Badge> : null}
          {Array.isArray(poem.tags) && poem.tags.length > 0 ? (
            poem.tags.map((t: string) => (
              <Badge key={t} variant="secondary">#{t}</Badge>
            ))
          ) : null}
        </div>
        </div>
      </CardContent>
    </Card>
  );
}
