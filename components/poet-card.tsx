import Link from "next/link";
import { BookOpen, Eye, Heart, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { LinkPending } from "@/components/link-pending";
import { VerifiedBadge } from "@/components/verified-badge";
import { T } from "@/components/i18n/localized";
import type { PoetHighlight } from "@/lib/poet-highlights";
import { poetPath } from "@/lib/seo/urls";

/**
 * One poet on the home page and in the /poets directory. Figures that are still
 * zero are left out: "0 likes" says nothing about a poet.
 */
export function PoetCard({
  poet,
  highlight,
}: {
  poet: {
    slug: string;
    nameAm: string;
    nameEn: string | null;
    poems: number;
    likes: number;
    verified?: boolean;
  };
  highlight?: PoetHighlight;
}) {
  const views = highlight?.views ?? 0;

  return (
    <Card className="content-card h-full border border-border bg-card py-0 shadow-none ring-0">
      <Link
        href={poetPath(poet.slug)}
        className="relative flex h-full flex-col p-4 text-left"
      >
        <LinkPending />
        <h3 className="text-base font-semibold">
          {poet.nameAm}
          {poet.verified ? <VerifiedBadge /> : null}
        </h3>
        {poet.nameEn ? (
          <span className="text-sm text-muted-foreground">{poet.nameEn}</span>
        ) : null}

        {highlight?.topPoemTitle ? (
          <span className="mt-3 flex min-w-0 items-start gap-2 text-sm">
            <Sparkles
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="block text-xs text-muted-foreground">
                <T
                  ns="Poets"
                  k={highlight.topPoemLikes > 0 ? "mostLoved" : "mostRead"}
                />
              </span>
              <span className="line-clamp-2 font-medium">
                {highlight.topPoemTitle}
              </span>
            </span>
          </span>
        ) : null}

        <span className="mt-auto flex flex-wrap gap-1.5 pt-4">
          <Badge variant="outline">
            <BookOpen aria-hidden="true" />
            <T ns="Poets" k="poemCount" values={{ count: poet.poems }} />
          </Badge>
          {poet.likes > 0 ? (
            <Badge variant="outline">
              <Heart aria-hidden="true" />
              <T ns="Poets" k="likeCount" values={{ count: poet.likes }} />
            </Badge>
          ) : null}
          {views > 0 ? (
            <Badge variant="outline">
              <Eye aria-hidden="true" />
              <T ns="Poets" k="readCount" values={{ count: views }} />
            </Badge>
          ) : null}
        </span>
      </Link>
    </Card>
  );
}
