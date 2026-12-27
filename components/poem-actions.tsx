"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FavoriteToggle } from "@/components/favorite-toggle";
import { SavePoemButton } from "@/components/save-poem-button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Copy, Heart, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { poemPath } from "@/lib/seo/urls";

// Fire and forget: called only after a share or copy has succeeded, and a
// failure here is never shown to the reader.
function recordShare(poemId: string) {
  void fetch(`/api/poems/${encodeURIComponent(poemId)}/share`, {
    method: "POST",
    credentials: "same-origin",
    keepalive: true,
  }).catch(() => {});
}

export function PoemActions({
  poemId,
  poemNumber = null,
  poemSlug = null,
  attributionStatus = null,
  title,
  body,
  poetNameAm,
  initialFavorited,
  initialFavoriteCount,
  canFavorite,
  showFavorite = true,
  showFavoriteCount = false,
  showCopyShare = true,
}: {
  poemId: string;
  poemNumber?: number | null;
  /** Missing on copies saved before addresses had slugs. */
  poemSlug?: string | null;
  attributionStatus?: string | null;
  title: string;
  body: string;
  poetNameAm: string;
  initialFavorited: boolean;
  initialFavoriteCount: number;
  canFavorite: boolean;
  showFavorite?: boolean;
  showFavoriteCount?: boolean;
  showCopyShare?: boolean;
}) {
  const tPoems = useTranslations("Poems");

  // Shared text for both share and copy. The poet name is always the Amharic
  // name regardless of UI locale — this is the poem's own content, which is
  // never translated. The URL is included at the end of the text itself, so
  // navigator.share must NOT also receive a separate `url` field (some share
  // targets would append it a second time). Body line breaks are preserved
  // exactly as stored.
  function buildShareText(): string {
    // Not window.location: a saved poem is read at /saved. An address without
    // the slug still works; it redirects.
    const path =
      poemNumber && poemSlug
        ? poemPath({ number: poemNumber, slug: poemSlug })
        : `/poems/${poemNumber ?? poemId}`;
    const url = `${process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || window.location.origin}${path}`;
    return [title, body, `በ ${poetNameAm}`, url].join("\n\n");
  }

  async function copyPoem() {
    try {
      await navigator.clipboard.writeText(buildShareText());
      toast.success(tPoems("poemCopied"));
      recordShare(poemId);
    } catch {
      toast.error(tPoems("copyError"));
    }
  }

  async function sharePoem() {
    try {
      if (navigator.share) {
        await navigator.share({ title, text: buildShareText() });
        recordShare(poemId);
        return;
      }

      await navigator.clipboard.writeText(buildShareText());
      toast.success(tPoems("linkCopied"));
      recordShare(poemId);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      toast.error(tPoems("shareError"));
    }
  }

  return (
    <TooltipProvider>
      <div className="flex shrink-0 items-center gap-2">
        {showFavorite && canFavorite ? (
          <FavoriteToggle
            poemId={poemId}
            initialFavorited={initialFavorited}
            initialFavoriteCount={initialFavoriteCount}
            showCount={showFavoriteCount}
          />
        ) : showFavorite ? (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  variant="outline"
                  size="icon"
                  className="rounded-full border-border bg-card text-secondary shadow-none transition hover:border-primary/60 hover:bg-accent"
                >
                  <Link href={`/login?next=${encodeURIComponent(`/poems/${poemNumber ?? poemId}`)}`} prefetch={false} rel="nofollow" aria-label={tPoems("loginToFavorite")}>
                    <Heart className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{tPoems("loginToFavorite")}</TooltipContent>
            </Tooltip>
            <span
              className="min-w-5 text-center text-xs font-medium text-muted-foreground"
              aria-label={tPoems("likesCount", { count: initialFavoriteCount })}
            >
              {initialFavoriteCount}
            </span>
          </>
        ) : null}

        {showCopyShare ? (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={copyPoem}
                  aria-label={tPoems("copyPoem")}
                  className="rounded-full border-border bg-card text-secondary shadow-none transition hover:border-primary/60 hover:bg-accent"
                >
                  <Copy className="size-4" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{tPoems("copyPoem")}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={sharePoem}
                  aria-label={tPoems("sharePoem")}
                  className="rounded-full border-border bg-card text-secondary shadow-none transition hover:border-primary/60 hover:bg-accent"
                >
                  <Share2 className="size-4" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{tPoems("sharePoem")}</TooltipContent>
            </Tooltip>

            <SavePoemButton
              poem={{
                id: poemId,
                number: poemNumber,
                slug: poemSlug ?? undefined,
                title,
                body,
                poetNameAm,
                attributionStatus,
              }}
            />
          </>
        ) : null}
      </div>
    </TooltipProvider>
  );
}
